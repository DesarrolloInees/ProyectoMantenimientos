package co.inees.mantenimientos.modulos.tecnico;

import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import co.inees.mantenimientos.core.Conv;
import co.inees.mantenimientos.core.Db;

/**
 * Paso 5 del servicio guiado: en vez de digitar todos los seriales, el técnico responde UNA pregunta sobre un dato de
 * la máquina elegido al azar (número, serial de la máquina, del router o de la UPS): elige sus últimos 3 dígitos entre
 * tres opciones. Prueba que está frente a la máquina sin que tenga que escribir nada (pedido del usuario, 09-12-2026).
 *
 * <ul>
 * <li>Solo se pregunta un dato que quedó igual en las dos últimas visitas (en la base hay muchos seriales mal
 * digitados) y que no se ve en pantalla: ni el ID de la máquina ni un número que esté en el nombre del punto.</li>
 * <li>La respuesta correcta queda en el servidor ({@code orden_servicio_flujo.datos.verif}); al celular solo van el
 * nombre del dato y las tres opciones.</li>
 * <li>Si no hay visitas anteriores con datos, si falla {@link #MAX_INTENTOS} veces o si dice que ninguna opción
 * coincide, escribe los datos a mano y el servicio queda marcado con ese resultado.</li>
 * </ul>
 */
@Component
public class VerificacionMaquina {

    private static final Logger log = LoggerFactory.getLogger(VerificacionMaquina.class);
    public static final int MAX_INTENTOS = 2;

    /** Campo del complemento → cómo se le nombra al técnico. */
    public static final Map<String, String> CAMPOS = new LinkedHashMap<>();
    static {
        CAMPOS.put("numero_maquina", "el número de la máquina");
        CAMPOS.put("serial_maquina", "el serial de la máquina");
        CAMPOS.put("serial_router", "el serial del router");
        CAMPOS.put("serial_ups", "el serial de la UPS");
    }

    private final Db db;
    private final SecureRandom azar = new SecureRandom();

    public VerificacionMaquina(Db db) {
        this.db = db;
    }

    /** Datos de la última visita y los campos que se pueden preguntar. */
    public record Conocidos(Map<String, String> ultimos, List<String> candidatos) {
    }

    /** Solo letras y dígitos, en mayúscula: «1.010.C0/00503» → «1010C000503». */
    static String limpio(Object v) {
        return Conv.str(v).replaceAll("[^0-9A-Za-z]", "").toUpperCase();
    }

    static String ultimos3(String limpio) {
        return limpio.length() <= 3 ? limpio : limpio.substring(limpio.length() - 3);
    }

    public Conocidos conocidos(int idOrden) {
        Map<String, String> ultimos = new LinkedHashMap<>();
        List<String> confiables = new ArrayList<>();
        List<String> otros = new ArrayList<>();
        try {
            Map<String, Object> o = db.one("""
                    SELECT p.nombre_punto, m.device_id
                    FROM ordenes_servicio os
                    LEFT JOIN punto p ON p.id_punto = os.id_punto
                    LEFT JOIN maquina m ON m.id_maquina = os.id_maquina
                    WHERE os.id_ordenes_servicio = :id""", "id", idOrden);
            String visibles = o == null ? "" : limpio(o.get("nombre_punto")) + "|" + limpio(o.get("device_id"));
            String finDevice = o == null ? "" : ultimos3(limpio(o.get("device_id")));
            // Últimas dos visitas terminadas (no fallidas) de la misma máquina, con datos del complemento.
            List<Map<String, Object>> h = db.list("""
                    SELECT c.numero_maquina, c.serial_maquina, c.serial_router, c.serial_ups
                    FROM ordenes_servicio actual
                    INNER JOIN ordenes_servicio os ON os.id_maquina = actual.id_maquina
                        AND os.id_ordenes_servicio <> actual.id_ordenes_servicio
                        AND os.estado = 1
                        AND (os.id_tipo_mantenimiento IS NULL OR os.id_tipo_mantenimiento <> 4)
                    INNER JOIN ordenes_servicio_complemento c ON c.id_orden_servicio = os.id_ordenes_servicio
                    WHERE actual.id_ordenes_servicio = :id
                    ORDER BY os.fecha_visita DESC, os.id_ordenes_servicio DESC
                    LIMIT 2""", "id", idOrden);
            if (h.isEmpty()) return new Conocidos(ultimos, List.of());
            for (String campo : CAMPOS.keySet()) {
                ultimos.put(campo, Conv.str(h.get(0).get(campo)).trim());
                String a = limpio(h.get(0).get(campo));
                if (a.length() < 3) continue; // vacío, «N/A» o muy corto
                if (visibles.contains(a) || ultimos3(a).equals(finDevice)) continue; // se vería en pantalla
                if (h.size() > 1 && a.equals(limpio(h.get(1).get(campo)))) confiables.add(campo);
                else otros.add(campo);
            }
        } catch (Exception e) {
            log.error("No se pudo leer el historial de la máquina (orden {}): {}", idOrden, e.getMessage());
        }
        return new Conocidos(ultimos, !confiables.isEmpty() ? confiables : otros);
    }

    /**
     * Pregunta nueva sobre un campo al azar, distinto de los ya preguntados si se puede. Devuelve null si no hay qué
     * preguntar. La pregunta incluye la respuesta correcta: no se envía al celular (ver {@link #publica}).
     */
    public Map<String, Object> nuevaPregunta(Conocidos k, List<String> preguntados) {
        List<String> pool = new ArrayList<>(k.candidatos());
        pool.removeAll(preguntados);
        if (pool.isEmpty()) pool = new ArrayList<>(k.candidatos());
        if (pool.isEmpty()) return null;
        String campo = pool.get(azar.nextInt(pool.size()));
        String correcta = ultimos3(limpio(k.ultimos().get(campo)));
        List<String> opciones = new ArrayList<>(List.of(correcta));
        for (int i = 0; opciones.size() < 3 && i < 50; i++) {
            String s = senuelo(correcta);
            if (!opciones.contains(s)) opciones.add(s);
        }
        Collections.shuffle(opciones, azar);
        Map<String, Object> p = new LinkedHashMap<>();
        p.put("campo", campo);
        p.put("correcta", correcta);
        p.put("opciones", opciones);
        return p;
    }

    /** Mismo patrón que la respuesta (dígito por dígito, letra por letra), con otros valores. */
    private String senuelo(String patron) {
        StringBuilder sb = new StringBuilder();
        for (char c : patron.toCharArray()) {
            sb.append(Character.isDigit(c) ? (char) ('0' + azar.nextInt(10)) : (char) ('A' + azar.nextInt(26)));
        }
        return sb.toString();
    }

    /** Lo que ve el celular: sin la respuesta correcta. */
    public static Map<String, Object> publica(Map<String, Object> v) {
        Map<String, Object> r = new LinkedHashMap<>();
        String campo = Conv.str(v.get("campo"));
        r.put("estado", Conv.str(v.get("resultado")));
        r.put("campo", CAMPOS.getOrDefault(campo, ""));
        r.put("opciones", v.getOrDefault("opciones", List.of()));
        r.put("digitos", Conv.str(v.get("correcta")).matches("\\d+"));
        r.put("intentos", Conv.toInt(v.get("intentos")));
        r.put("max", MAX_INTENTOS);
        return r;
    }

    /** Texto para el PDF y la oficina. */
    public static String resumen(Map<String, Object> v) {
        if (v == null) return "";
        String campo = CAMPOS.getOrDefault(Conv.str(v.get("campo")), "un dato de la máquina");
        return switch (Conv.str(v.get("resultado"))) {
            case "ok" -> "Superada con " + campo + (Conv.toInt(v.get("intentos")) > 0 ? " (al segundo intento)" : "");
            case "fallida" -> "No superada: falló " + MAX_INTENTOS + " veces y escribió los datos a mano";
            case "ninguna" -> "Ninguna opción coincidía con la máquina: escribió los datos a mano";
            case "sin_historial" -> "Sin visitas anteriores con datos: escribió los datos a mano";
            default -> "";
        };
    }
}
