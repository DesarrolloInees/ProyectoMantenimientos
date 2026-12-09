package co.inees.mantenimientos.modulos.tecnico;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import co.inees.mantenimientos.core.Archivos;
import co.inees.mantenimientos.core.Conv;
import co.inees.mantenimientos.core.Db;
import co.inees.mantenimientos.core.F;
import co.inees.mantenimientos.core.Req;

/**
 * Flujo guiado del servicio en campo: el técnico diligencia cada servicio en los 20 pasos del instructivo
 * «Orden en que se deberían diligenciar los servicios», uno por pantalla, en orden y sin saltarse ninguno.
 *
 * <ul>
 * <li>El avance y los datos nuevos viven en {@code orden_servicio_flujo} (ver sql/2026-12-01-flujo-guiado-del-servicio.sql).</li>
 * <li>Las horas (ingreso, inicio de la intervención, contacto con soporte, salida) las toma el servidor, no el celular.</li>
 * <li>Cada paso se valida aquí antes de avanzar; al final se vuelve a revisar todo y recién ahí se escribe el servicio
 * en las tablas de siempre ({@code ordenes_servicio}, complemento, repuestos, remisión), igual que el formulario anterior.</li>
 * </ul>
 */
@Component
public class FlujoServicio {

    private static final Logger log = LoggerFactory.getLogger(FlujoServicio.class);

    public static final int TERMINADO = 21;
    /** Fotos mínimas (antes + remisión + después) de un servicio que sí se hizo: una de cada una (decisión del usuario, 09-12-2026). */
    public static final int MIN_FOTOS = 3;
    /** Minutos que se espera al soporte remoto de Prosegur antes de dejar la foto del chat o la llamada. */
    public static final int ESPERA_SOPORTE_MIN = 15;
    /** tipo_mantenimiento «Fallido». */
    public static final int TIPO_FALLIDO = 4;
    /** tipo_mantenimiento «Garantía»: el técnico no lo elige (igual que antes). */
    public static final int TIPO_GARANTIA = 5;
    public static final String SOPORTE_SIN_RESPUESTA = "SIN RESPUESTA (EVIDENCIA ADJUNTA)";
    private static final DateTimeFormatter HMS = DateTimeFormatter.ofPattern("HH:mm:ss");

    /** Títulos de los 20 pasos, con el número del instructivo. */
    public static final Map<Integer, String> TITULOS = new LinkedHashMap<>();
    static {
        TITULOS.put(1, "¿Te dieron ingreso en los primeros 5 minutos?");
        TITULOS.put(2, "Hora de ingreso al punto");
        TITULOS.put(3, "Validación del servicio fallido");
        TITULOS.put(4, "Inicio de la intervención");
        TITULOS.put(5, "Verificación de la máquina");
        TITULOS.put(6, "Remisión del servicio");
        TITULOS.put(7, "Fallas de la máquina");
        TITULOS.put(8, "Estado inicial y foto del antes");
        TITULOS.put(9, "Novedad del estado inicial");
        TITULOS.put(10, "Intervención");
        TITULOS.put(11, "Registro documental");
        TITULOS.put(12, "Tipo de servicio realizado");
        TITULOS.put(13, "Componentes cambiados");
        TITULOS.put(14, "Evidencias fotográficas");
        TITULOS.put(15, "Pendientes de la máquina");
        TITULOS.put(16, "Modalidad operativa");
        TITULOS.put(17, "Soporte remoto de Prosegur");
        TITULOS.put(18, "Calificación del cliente");
        TITULOS.put(19, "Firma del cliente");
        TITULOS.put(20, "Hora de salida");
    }

    /** Servicio que se hizo: todos los pasos menos el 3 (fallido). */
    public static final List<Integer> RUTA_NORMAL = List.of(1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20);
    /** Fallido (no dieron ingreso o no dejaron intervenir): sin máquina, fallas, intervención ni componentes. */
    public static final List<Integer> RUTA_FALLIDO = List.of(1, 2, 3, 6, 8, 14, 15, 16, 17, 18, 19, 20);
    /** Pasos que registran una hora: una vez pasados no se puede volver a ellos. */
    private static final Set<Integer> CON_HORA = Set.of(1, 2, 4);

    private final Db db;
    private final TecnicoReporteModelo m;
    private final Archivos archivos;
    private final VerificacionMaquina verificacion;
    private volatile boolean tablaVerificada;

    public FlujoServicio(Db db, TecnicoReporteModelo m, Archivos archivos, VerificacionMaquina verificacion) {
        this.db = db;
        this.m = m;
        this.archivos = archivos;
        this.verificacion = verificacion;
    }

    /** La tabla existe (se aplicó el cambio de base). Solo se recuerda el «sí»: si falta, se vuelve a mirar en la próxima llamada. */
    public boolean tablaLista() {
        if (tablaVerificada) return true;
        try {
            long n = db.scalarLong("SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orden_servicio_flujo'");
            tablaVerificada = n > 0;
        } catch (Exception e) {
            log.error("No se pudo verificar orden_servicio_flujo: {}", e.getMessage());
        }
        return tablaVerificada;
    }

    public static List<Integer> ruta(boolean fallido) {
        return fallido ? RUTA_FALLIDO : RUTA_NORMAL;
    }

    public static boolean esFallido(Map<String, Object> fila) {
        return Conv.toInt(fila.get("fallido")) == 1;
    }

    public Map<String, Object> leer(int idOrden) {
        return db.one("SELECT * FROM orden_servicio_flujo WHERE id_orden_servicio = :id", "id", idOrden);
    }

    /** Crea el registro del flujo si no existe. La llegada es la hora en que deslizó «iniciar servicio». */
    public Map<String, Object> asegurar(int idOrden, Map<String, Object> orden) {
        Map<String, Object> f = leer(idOrden);
        if (f != null) return f;
        String he = Conv.str(orden.get("hora_entrada"));
        String fv = Conv.str(orden.get("fecha_visita"));
        String llegada = he.isEmpty() ? F.ahora() : (fv.length() >= 10 ? fv.substring(0, 10) : F.hoy()) + " " + (he.length() == 5 ? he + ":00" : he);
        db.update("INSERT IGNORE INTO orden_servicio_flujo (id_orden_servicio, paso_actual, hora_llegada, datos) VALUES (:id, 1, :llegada, '{}')",
                "id", idOrden, "llegada", llegada);
        return leer(idOrden);
    }

    /** Lo llama «iniciar servicio» (deslizar en Hoy): deja la llegada registrada. Si la tabla no existe, no hace nada. */
    public void registrarLlegada(int idOrden) {
        try {
            if (!tablaLista()) return;
            db.update("INSERT IGNORE INTO orden_servicio_flujo (id_orden_servicio, paso_actual, hora_llegada, datos) VALUES (:id, 1, :ahora, '{}')",
                    "id", idOrden, "ahora", F.ahora());
        } catch (Exception e) {
            log.warn("No se pudo registrar la llegada del flujo {}: {}", idOrden, e.getMessage());
        }
    }

    public static Map<String, Object> datos(Map<String, Object> fila) {
        Object o = Req.jsonDecode(Conv.str(fila.get("datos"), "{}"));
        return o instanceof Map<?, ?> ? new LinkedHashMap<>(Conv.map(o)) : new LinkedHashMap<>();
    }

    /** Fotos ya subidas por tipo. */
    public Map<String, Integer> fotos(int idOrden) {
        Map<String, Integer> r = new LinkedHashMap<>();
        for (String t : List.of("antes", "remision", "despues", "soporte", "firma")) r.put(t, 0);
        for (var e : m.obtenerEvidenciasPorOrden(idOrden)) r.merge(Conv.str(e.get("tipo_evidencia")), 1, Integer::sum);
        return r;
    }

    /** Estado que necesita la pantalla después de cada paso. */
    public Map<String, Object> estado(int idOrden) {
        Map<String, Object> f = leer(idOrden);
        if (Conv.toInt(f.get("paso_actual")) == 5 && prepararVerificacion(idOrden, f)) f = leer(idOrden);
        Map<String, Object> flujo = new LinkedHashMap<>(f);
        Map<String, Object> publicos = datos(f);
        publicos.remove("verif"); // trae la respuesta correcta de la verificación: nunca sale al celular
        flujo.put("datos", publicos);
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("flujo", flujo);
        r.put("ruta", ruta(esFallido(f)));
        r.put("fotos", fotos(idOrden));
        r.put("ahora", F.ahora());
        Map<String, Object> v = verif(datos(f));
        if (v != null) r.put("verificacion", VerificacionMaquina.publica(v));
        return r;
    }

    // ================================================================ VERIFICACIÓN DE LA MÁQUINA (paso 5)

    @SuppressWarnings("unchecked")
    static Map<String, Object> verif(Map<String, Object> d) {
        Object v = d.get("verif");
        return v instanceof Map<?, ?> ? (Map<String, Object>) v : null;
    }

    /** Si el paso 5 aún no tiene pregunta, la arma (o marca «sin_historial»). Devuelve true si guardó algo. */
    private boolean prepararVerificacion(int idOrden, Map<String, Object> f) {
        Map<String, Object> d = datos(f);
        if (verif(d) != null) return false;
        Map<String, Object> v = new LinkedHashMap<>();
        v.put("intentos", 0);
        v.put("preguntados", new ArrayList<String>());
        Map<String, Object> p = verificacion.nuevaPregunta(verificacion.conocidos(idOrden), List.of());
        if (p == null) {
            v.put("resultado", "sin_historial");
        } else {
            v.putAll(p);
            v.put("resultado", "pendiente");
        }
        d.put("verif", v);
        actualizar(idOrden, Map.of("datos", Req.jsonEncode(d)));
        return true;
    }

    // ================================================================ AVANZAR

    /** Error de validación del paso: el mensaje se muestra tal cual debajo del paso. */
    public static class Rechazo extends RuntimeException {
        public Rechazo(String msj) {
            super(msj);
        }
    }

    private static String texto(Map<String, Object> in, String k) {
        return Conv.str(in.get(k)).trim();
    }

    private static String obligatorio(Map<String, Object> in, String k, int min, int max, String nombre) {
        String v = texto(in, k);
        if (v.codePointCount(0, v.length()) < min) throw new Rechazo(min <= 1 ? "Escribe " + nombre + "." : "Escribe " + nombre + " (mínimo " + min + " caracteres).");
        if (v.codePointCount(0, v.length()) > max) throw new Rechazo(Character.toUpperCase(nombre.charAt(0)) + nombre.substring(1) + ": máximo " + max + " caracteres.");
        return v;
    }

    private static boolean si(Map<String, Object> in, String k) {
        String v = Conv.str(in.get(k));
        return "1".equals(v) || "true".equalsIgnoreCase(v);
    }

    private static boolean enLista(List<Map<String, Object>> lista, String campo, Object valor) {
        String v = Conv.str(valor);
        return !v.isEmpty() && lista.stream().anyMatch(x -> v.equals(Conv.str(x.get(campo))));
    }

    private static int minutosDesde(Object fechaHora) {
        LocalDateTime d = F.fechaHora(fechaHora);
        return d == null ? 0 : (int) Duration.between(d, LocalDateTime.now()).toMinutes();
    }

    public List<Map<String, Object>> tiposServicio() {
        return m.obtenerTiposMantenimientoTecnico().stream().filter(t -> Conv.toInt(t.get("id_tipo_mantenimiento")) != TIPO_FALLIDO).toList();
    }

    private boolean esCorrectivo(Object idTipo) {
        String nombre = tiposServicio().stream().filter(t -> Conv.str(t.get("id_tipo_mantenimiento")).equals(Conv.str(idTipo)))
                .map(t -> Conv.str(t.get("nombre_completo"))).findFirst().orElse("");
        return nombre.toUpperCase().contains("CORRECTIVO");
    }

    /**
     * Guarda el paso que está en pantalla y avanza al siguiente de la ruta. Solo se acepta el paso actual: no se puede
     * saltar hacia adelante. {@code accion} distingue las variantes de un mismo paso (p. ej. ingreso o fallido).
     */
    public String guardarPaso(int idOrden, int idTec, int paso, String accion, Map<String, Object> in) {
        Map<String, Object> f = leer(idOrden);
        int actual = Conv.toInt(f.get("paso_actual"));
        if (actual == TERMINADO) throw new Rechazo("Este servicio ya está terminado.");
        if (paso != actual) throw new Rechazo("Este paso no es el que sigue. Actualiza la pantalla para continuar donde vas.");
        boolean fallido = esFallido(f);
        if (!ruta(fallido).contains(paso)) throw new Rechazo("Este paso no aplica para este servicio.");
        Map<String, Object> d = datos(f);
        Map<String, Object> cols = new LinkedHashMap<>();
        Integer siguiente = null;
        String aviso = null;

        switch (paso) {
            case 1 -> {
                String v = texto(in, "ingreso_5_min");
                if (!"1".equals(v) && !"0".equals(v)) throw new Rechazo("Elige si te dieron o no ingreso en los primeros 5 minutos.");
                cols.put("ingreso_5_min", Integer.parseInt(v));
                if (f.get("hora_respuesta_ingreso") == null) cols.put("hora_respuesta_ingreso", F.ahora());
            }
            case 2 -> {
                if ("fallido".equals(accion)) {
                    cols.put("fallido", 1);
                    siguiente = 3;
                } else {
                    if (f.get("hora_ingreso") == null) cols.put("hora_ingreso", F.ahora());
                }
            }
            case 3 -> {
                cols.put("fallido_validado_con", obligatorio(in, "fallido_validado_con", 3, 80, "el nombre de la persona con la que validaste el fallido"));
                cols.put("fallido_motivo", obligatorio(in, "fallido_motivo", 10, 2000, "el motivo del fallido"));
            }
            case 4 -> {
                if ("fallido".equals(accion)) {
                    cols.put("fallido", 1);
                    siguiente = 3;
                } else {
                    if (f.get("hora_inicio_intervencion") == null) cols.put("hora_inicio_intervencion", F.ahora());
                }
            }
            case 5 -> {
                Map<String, Object> v = verif(d);
                String res = v == null ? "" : Conv.str(v.get("resultado"));
                if ("pendiente".equals(res)) {
                    if ("ninguna".equals(accion)) {
                        v.put("resultado", "ninguna");
                        siguiente = 5;
                    } else {
                        String op = texto(in, "opcion").toUpperCase();
                        if (op.isEmpty()) throw new Rechazo("Elige una de las tres opciones.");
                        if (op.equals(Conv.str(v.get("correcta")))) {
                            v.put("resultado", "ok");
                            // Verificada: los datos de la máquina son los de la última visita.
                            verificacion.conocidos(idOrden).ultimos().forEach(d::put);
                        } else {
                            int intentos = Conv.toInt(v.get("intentos")) + 1;
                            List<String> preguntados = new ArrayList<>(Req.asList(v.get("preguntados")).stream().map(Conv::str).toList());
                            preguntados.add(Conv.str(v.get("campo")));
                            v.put("intentos", intentos);
                            v.put("preguntados", preguntados);
                            siguiente = 5;
                            if (intentos >= VerificacionMaquina.MAX_INTENTOS) {
                                v.put("resultado", "fallida");
                                aviso = "No coincide. Escribe los datos tal como aparecen en la máquina: el servicio queda marcado para revisión.";
                            } else {
                                Map<String, Object> p = verificacion.nuevaPregunta(verificacion.conocidos(idOrden), preguntados);
                                if (p != null) v.putAll(p);
                                aviso = "No coincide. Revisa bien la máquina: ahora te preguntamos otro dato.";
                            }
                        }
                    }
                } else if (!"ok".equals(res)) {
                    // Sin verificación posible o no superada: se escriben a mano.
                    d.put("numero_maquina", obligatorio(in, "numero_maquina", 1, 30, "el número de la máquina"));
                    d.put("serial_maquina", obligatorio(in, "serial_maquina", 1, 30, "el serial de la máquina"));
                    d.put("serial_router", obligatorio(in, "serial_router", 1, 30, "el serial del router (o N/A si no tiene)"));
                    d.put("serial_ups", obligatorio(in, "serial_ups", 1, 30, "el serial de la UPS (o N/A si no tiene)"));
                }
            }
            case 6 -> {
                String rem = texto(in, "numero_remision");
                if (rem.isEmpty()) throw new Rechazo("Selecciona la remisión del servicio.");
                if (!enLista(m.obtenerRemisionesTecnico(idTec), "numero_remision", rem)) throw new Rechazo("La remisión " + rem + " no está disponible a tu nombre.");
                d.put("numero_remision", rem);
            }
            case 7 -> cols.put("fallas_reportadas", obligatorio(in, "fallas_reportadas", 3, 2000, "las fallas que verificaste o que reporta el cliente"));
            case 8 -> {
                if (!enLista(m.obtenerEstadosMaquina(), "id_estado", in.get("id_estado_inicial"))) throw new Rechazo("Elige el estado inicial de la máquina.");
                // La foto del «antes» se toma aquí, cuando dice si la máquina llegó operativa o no (pedido del usuario, 09-12-2026).
                if (fotos(idOrden).get("antes") < 1) {
                    throw new Rechazo(fallido ? "Toma la foto del punto (fachada o lugar donde no te dieron ingreso)." : "Toma la foto del «antes»: cómo encontraste la máquina.");
                }
                d.put("id_estado_inicial", Conv.toInt(in.get("id_estado_inicial")));
            }
            case 9 -> {
                if (si(in, "sin_novedad")) {
                    d.put("sin_novedad_inicial", 1);
                    d.put("novedad_estado_inicial", "");
                } else {
                    d.put("sin_novedad_inicial", 0);
                    d.put("novedad_estado_inicial", obligatorio(in, "novedad_estado_inicial", 3, 500, "la novedad del estado inicial (o marca «Sin novedad»)"));
                }
            }
            case 10 -> {
                if (!si(in, "limpieza_realizada")) throw new Rechazo("La intervención empieza por la limpieza: confirma que la hiciste.");
                cols.put("limpieza_realizada", 1);
                d.put("actividades_realizadas", obligatorio(in, "actividades_realizadas", 10, 4000, "lo que hiciste en la máquina"));
            }
            case 11 -> {
                if (!si(in, "registro_documental")) throw new Rechazo("Confirma que realizaste el registro documental.");
                cols.put("registro_documental", 1);
            }
            case 12 -> {
                if (!enLista(tiposServicio(), "id_tipo_mantenimiento", in.get("id_tipo_mantenimiento"))) throw new Rechazo("Elige el tipo de servicio que realizaste.");
                d.put("id_tipo_mantenimiento", Conv.toInt(in.get("id_tipo_mantenimiento")));
            }
            case 13 -> {
                List<Map<String, Object>> reps = new ArrayList<>();
                List<Map<String, Object>> catalogo = m.obtenerTodosLosRepuestos();
                for (Object o : Req.asList(in.get("repuestos"))) {
                    Map<String, Object> r = Conv.map(o);
                    int cant = Conv.toInt(r.get("cantidad"));
                    String origen = Conv.str(r.get("origen")).toUpperCase();
                    if (!enLista(catalogo, "id_repuesto", r.get("id")) || cant < 1 || !List.of("INEES", "PROSEGUR").contains(origen)) {
                        throw new Rechazo("Revisa los componentes: hay uno sin repuesto válido, cantidad u origen.");
                    }
                    Map<String, Object> x = new LinkedHashMap<>();
                    x.put("id", Conv.str(r.get("id")));
                    x.put("nombre", Conv.str(r.get("nombre")));
                    x.put("origen", origen);
                    x.put("cantidad", cant);
                    if (r.containsKey("enInventario")) x.put("enInventario", r.get("enInventario"));
                    reps.add(x);
                }
                String motivo = texto(in, "sin_componentes_motivo");
                if (esCorrectivo(d.get("id_tipo_mantenimiento")) && reps.isEmpty() && motivo.codePointCount(0, motivo.length()) < 10) {
                    throw new Rechazo("Es un correctivo: agrega los componentes que cambiaste o explica por qué no cambiaste ninguno (mínimo 10 caracteres).");
                }
                if (motivo.length() > 255) throw new Rechazo("La explicación: máximo 255 caracteres.");
                d.put("repuestos", reps);
                cols.put("sin_componentes_motivo", reps.isEmpty() && !motivo.isEmpty() ? motivo : null);
            }
            case 14 -> {
                Map<String, Integer> n = fotos(idOrden);
                int antes = n.get("antes"), rem = n.get("remision"), despues = n.get("despues");
                if (antes < 1) throw new Rechazo(fallido ? "Sube al menos una foto del punto (fachada o lugar donde no te dieron ingreso)." : "Sube al menos una foto del «Antes».");
                if (rem < 1) throw new Rechazo("Sube la foto de la remisión.");
                if (!fallido) {
                    if (despues < 1) throw new Rechazo("Sube al menos una foto del «Después».");
                    int total = antes + rem + despues;
                    if (total < MIN_FOTOS) throw new Rechazo("Llevas " + total + " fotos: se piden mínimo " + MIN_FOTOS + " entre antes, remisión y después.");
                }
            }
            case 15 -> {
                d.put("pendientes", obligatorio(in, "pendientes", 2, 2000, "los pendientes de la máquina (o «Sin pendientes»)"));
                if (!fallido) {
                    if (!enLista(m.obtenerEstadosMaquina(), "id_estado", in.get("id_estado_maquina"))) throw new Rechazo("Elige cómo queda la máquina.");
                    d.put("id_estado_maquina", Conv.toInt(in.get("id_estado_maquina")));
                }
            }
            case 16 -> {
                if (!enLista(m.obtenerModalidades(), "id_modalidad", in.get("id_modalidad"))) throw new Rechazo("Elige la modalidad operativa.");
                d.put("id_modalidad", Conv.toInt(in.get("id_modalidad")));
            }
            case 17 -> {
                if ("contacto".equals(accion)) {
                    if (f.get("hora_contacto_soporte") == null) cols.put("hora_contacto_soporte", F.ahora());
                    siguiente = 17;
                } else if ("sin_respuesta".equals(accion)) {
                    if (f.get("hora_contacto_soporte") == null) throw new Rechazo("Primero registra a qué hora te comunicaste con soporte.");
                    int min = minutosDesde(f.get("hora_contacto_soporte"));
                    if (min < ESPERA_SOPORTE_MIN) throw new Rechazo("Debes esperar " + ESPERA_SOPORTE_MIN + " minutos desde la comunicación (van " + Math.max(min, 0) + ").");
                    if (fotos(idOrden).get("soporte") < 1) throw new Rechazo("Sube la foto del chat o de la llamada a Prosegur.");
                    cols.put("soporte_contesto", 0);
                    d.put("soporte_remoto", SOPORTE_SIN_RESPUESTA);
                } else {
                    cols.put("soporte_contesto", 1);
                    d.put("soporte_remoto", obligatorio(in, "soporte_remoto", 3, 40, "el nombre de la persona de soporte remoto de Prosegur"));
                }
            }
            case 18 -> {
                if (!enLista(m.obtenerCalificaciones(), "id_calificacion", in.get("id_calificacion"))) throw new Rechazo("Elige la calificación que da el cliente.");
                d.put("id_calificacion", Conv.toInt(in.get("id_calificacion")));
            }
            case 19 -> {
                d.put("administrador_punto", obligatorio(in, "administrador_punto", 3, 40, "el nombre de quien firma"));
                String cel = texto(in, "celular_encargado").replaceAll("[^0-9]", "");
                if (!cel.isEmpty() && (cel.length() < 7 || cel.length() > 12)) throw new Rechazo("El celular debe tener entre 7 y 12 dígitos.");
                d.put("celular_encargado", cel);
                String firma = texto(in, "firma");
                if (firma.isEmpty()) {
                    if (fotos(idOrden).get("firma") < 1) throw new Rechazo("Falta la firma del cliente.");
                } else {
                    guardarFirma(idOrden, Conv.str(d.get("numero_remision")), firma);
                }
            }
            default -> throw new Rechazo("El paso 20 se completa deslizando «Terminar servicio».");
        }

        if (siguiente == null) siguiente = despues(ruta(Conv.toInt(cols.getOrDefault("fallido", f.get("fallido"))) == 1), paso);
        cols.put("paso_actual", siguiente);
        cols.put("datos", Req.jsonEncode(d));
        actualizar(idOrden, cols);
        return aviso;
    }

    private static int despues(List<Integer> ruta, int paso) {
        int i = ruta.indexOf(paso);
        return i >= 0 && i + 1 < ruta.size() ? ruta.get(i + 1) : ruta.get(ruta.size() - 1);
    }

    private void actualizar(int idOrden, Map<String, Object> cols) {
        Map<String, Object> p = new LinkedHashMap<>(cols);
        p.put("id", idOrden);
        StringBuilder sql = new StringBuilder("UPDATE orden_servicio_flujo SET ");
        int i = 0;
        for (String k : cols.keySet()) sql.append(i++ > 0 ? ", " : "").append(k).append(" = :").append(k);
        db.update(sql.append(" WHERE id_orden_servicio = :id").toString(), p);
    }

    private void guardarFirma(int idOrden, String remision, String firma) {
        String[] partes = firma.split(",");
        if (partes.length != 2 || !partes[0].startsWith("data:image/png")) throw new Rechazo("La firma no llegó bien. Vuelve a firmar.");
        byte[] bytes;
        try {
            bytes = Base64.getMimeDecoder().decode(partes[1]);
        } catch (IllegalArgumentException e) {
            throw new Rechazo("La firma no llegó bien. Vuelve a firmar.");
        }
        String carpeta = !remision.isEmpty() ? remision : "SIN_REMISION_" + idOrden;
        String num = !remision.isEmpty() ? remision : "ORDEN-" + idOrden;
        String ruta = "uploads/imagenes_servicios/" + carpeta + "/REM-" + num + "_firma_" + Archivos.uniqid() + ".png";
        try {
            archivos.guardar(bytes, "app/" + ruta);
        } catch (Exception e) {
            log.error("Error guardando firma del flujo {}: {}", idOrden, e.getMessage());
            throw new Rechazo("No se pudo guardar la firma. Intenta de nuevo.");
        }
        m.eliminarEvidenciaPorTipo(idOrden, "firma");
        if (!m.guardarEvidenciaFoto(idOrden, "firma", ruta)) throw new Rechazo("No se pudo registrar la firma. Intenta de nuevo.");
    }

    // ================================================================ VOLVER

    /** Vuelve al paso anterior para corregir. No se vuelve a los pasos que registran una hora (1, 2 y 4). */
    public void volver(int idOrden) {
        Map<String, Object> f = leer(idOrden);
        int actual = Conv.toInt(f.get("paso_actual"));
        if (actual == TERMINADO) throw new Rechazo("Este servicio ya está terminado.");
        if (actual == 3) {
            // Deshacer «fallido»: regresa a donde se marcó (sin ingreso → paso 2; con ingreso → paso 4).
            Map<String, Object> cols = new LinkedHashMap<>();
            cols.put("fallido", 0);
            cols.put("paso_actual", f.get("hora_ingreso") == null ? 2 : 4);
            actualizar(idOrden, cols);
            return;
        }
        List<Integer> r = ruta(esFallido(f));
        int i = r.indexOf(actual);
        if (i <= 0) throw new Rechazo("No hay paso anterior.");
        int anterior = r.get(i - 1);
        if (CON_HORA.contains(anterior)) throw new Rechazo("El paso anterior registró una hora y no se puede cambiar.");
        actualizar(idOrden, Map.of("paso_actual", anterior));
    }

    // ================================================================ TERMINAR (paso 20)

    /** Revisa que todo lo obligatorio de la ruta esté completo. Devuelve el paso que falta o null. */
    public Map<String, Object> faltante(int idOrden, Map<String, Object> f) {
        boolean fallido = esFallido(f);
        Map<String, Object> d = datos(f);
        Map<Integer, Boolean> ok = new LinkedHashMap<>();
        ok.put(1, f.get("ingreso_5_min") != null);
        ok.put(2, fallido || f.get("hora_ingreso") != null);
        ok.put(3, !fallido || (!Conv.empty(f.get("fallido_validado_con")) && !Conv.empty(f.get("fallido_motivo"))));
        ok.put(4, f.get("hora_inicio_intervencion") != null);
        Map<String, Object> v = verif(d);
        ok.put(5, (v != null && "ok".equals(v.get("resultado")))
                || (!Conv.empty(d.get("numero_maquina")) && !Conv.empty(d.get("serial_maquina")) && !Conv.empty(d.get("serial_router")) && !Conv.empty(d.get("serial_ups"))));
        ok.put(6, !Conv.empty(d.get("numero_remision")));
        ok.put(7, !Conv.empty(f.get("fallas_reportadas")));
        Map<String, Integer> n = fotos(idOrden);
        ok.put(8, !Conv.empty(d.get("id_estado_inicial")) && n.get("antes") >= 1);
        ok.put(9, Conv.toInt(d.get("sin_novedad_inicial")) == 1 || !Conv.empty(d.get("novedad_estado_inicial")));
        ok.put(10, Conv.toInt(f.get("limpieza_realizada")) == 1 && !Conv.empty(d.get("actividades_realizadas")));
        ok.put(11, Conv.toInt(f.get("registro_documental")) == 1);
        ok.put(12, !Conv.empty(d.get("id_tipo_mantenimiento")));
        ok.put(13, !esCorrectivo(d.get("id_tipo_mantenimiento")) || !Req.asList(d.get("repuestos")).isEmpty() || !Conv.empty(f.get("sin_componentes_motivo")));
        int total = n.get("antes") + n.get("remision") + n.get("despues");
        ok.put(14, n.get("antes") >= 1 && n.get("remision") >= 1 && (fallido || (n.get("despues") >= 1 && total >= MIN_FOTOS)));
        ok.put(15, !Conv.empty(d.get("pendientes")) && (fallido || !Conv.empty(d.get("id_estado_maquina"))));
        ok.put(16, !Conv.empty(d.get("id_modalidad")));
        ok.put(17, f.get("soporte_contesto") != null && !Conv.empty(d.get("soporte_remoto")) && (Conv.toInt(f.get("soporte_contesto")) == 1 || n.get("soporte") >= 1));
        ok.put(18, !Conv.empty(d.get("id_calificacion")));
        ok.put(19, !Conv.empty(d.get("administrador_punto")) && n.get("firma") >= 1);
        for (int paso : ruta(fallido)) {
            if (paso == 20) break;
            if (!Boolean.TRUE.equals(ok.get(paso))) {
                Map<String, Object> r = new LinkedHashMap<>();
                r.put("paso", paso);
                r.put("titulo", TITULOS.get(paso));
                return r;
            }
        }
        return null;
    }

    /** «HH:MM» entre dos horas del mismo día (o pasando la medianoche), como calcularTiempo() del formulario. */
    static String duracion(LocalDateTime desde, LocalDateTime hasta) {
        long min = Duration.between(desde, hasta).toMinutes();
        if (min < 0) min += 1440;
        return String.format("%02d:%02d", min / 60, min % 60);
    }

    /**
     * Termina el servicio: toma la hora de salida y escribe todo en las tablas del servicio igual que el formulario
     * anterior (tecnicoReporte/guardar). Devuelve el mensaje para el técnico.
     */
    public String terminar(int idOrden, int idTec, Map<String, Object> real, String lat, String lon) {
        Map<String, Object> f = leer(idOrden);
        if (Conv.toInt(f.get("paso_actual")) != 20) throw new Rechazo("Aún no llegas al último paso.");
        Map<String, Object> falta = faltante(idOrden, f);
        if (falta != null) {
            actualizar(idOrden, Map.of("paso_actual", falta.get("paso")));
            throw new Rechazo("Falta completar el paso " + falta.get("paso") + " (" + falta.get("titulo") + "). Te llevamos ahí.");
        }
        boolean fallido = esFallido(f);
        Map<String, Object> d = datos(f);
        LocalDateTime salida = LocalDateTime.now().withNano(0);
        LocalDateTime entrada = F.fechaHora(f.get(fallido && f.get("hora_ingreso") == null ? "hora_llegada" : "hora_ingreso"));
        if (entrada == null) entrada = salida;
        String rem = Conv.str(d.get("numero_remision"));

        String actividades;
        if (fallido) {
            actividades = "SERVICIO FALLIDO. Validado con: " + Conv.str(f.get("fallido_validado_con")) + ". Motivo: " + Conv.str(f.get("fallido_motivo"));
        } else {
            String nov = Conv.str(d.get("novedad_estado_inicial")).trim();
            String base = Conv.str(d.get("actividades_realizadas")).trim();
            actividades = nov.isEmpty() ? base : "[ESTADO INICIAL: " + nov + "] " + base;
        }
        String jsonRepuestos = fallido ? "[]" : Req.jsonEncode(Req.asList(d.get("repuestos")));

        Map<String, Object> c = new LinkedHashMap<>();
        c.put("id_orden_servicio", idOrden);
        c.put("numero_maquina", fallido ? null : d.get("numero_maquina"));
        c.put("serial_maquina", fallido ? null : d.get("serial_maquina"));
        c.put("serial_router", fallido ? null : d.get("serial_router"));
        c.put("serial_ups", fallido ? null : d.get("serial_ups"));
        c.put("pendientes", d.get("pendientes"));
        c.put("administrador_punto", d.get("administrador_punto"));
        c.put("celular_encargado", Conv.nullIfEmpty(d.get("celular_encargado")));
        c.put("id_estado_inicial", d.get("id_estado_inicial"));
        c.put("novedad_estado_inicial", fallido ? null : Conv.nullIfEmpty(Conv.str(d.get("novedad_estado_inicial")).trim()));
        c.put("latitud_fin", lat);
        c.put("longitud_fin", lon);
        if (!m.guardarDatosComplementarios(c)) throw new Rechazo("No se pudieron guardar los datos de la máquina. Intenta de nuevo.");

        Map<String, Object> s = new LinkedHashMap<>();
        s.put("id_ordenes_servicio", idOrden);
        s.put("id_tecnico", idTec);
        s.put("id_cliente", real.get("id_cliente"));
        s.put("id_punto", real.get("id_punto"));
        s.put("numero_remision", rem);
        s.put("hora_entrada", entrada.format(HMS));
        s.put("hora_salida", salida.format(HMS));
        s.put("tiempo_servicio", duracion(entrada, salida));
        s.put("actividades_realizadas", actividades);
        s.put("id_estado_maquina", fallido ? d.get("id_estado_inicial") : d.get("id_estado_maquina"));
        s.put("id_calificacion", d.get("id_calificacion"));
        s.put("id_modalidad", d.get("id_modalidad"));
        s.put("id_tipo_mantenimiento", fallido ? TIPO_FALLIDO : d.get("id_tipo_mantenimiento"));
        s.put("soporte_remoto", d.get("soporte_remoto"));
        s.put("tiene_novedad", m.resolverTieneNovedad(idOrden, "0", true));
        s.put("detalle_novedad", null);
        s.put("repuestos_tecnico", jsonRepuestos);
        if (!m.guardarReporteTecnico(s)) throw new Rechazo("Error al registrar el servicio en la base de datos. Intenta de nuevo.");

        m.actualizarFechaModificacion(idOrden);
        String fv = Conv.str(real.get("fecha_visita"));
        m.actualizarUltimaVisitaPunto(real.get("id_punto"), fv.isEmpty() ? F.hoy() : fv, s.get("id_tipo_mantenimiento"));
        // Ciclo de contingencias (V-11.12): si la máquina queda OPERATIVA, sale de "fuera de servicio".
        m.restaurarMaquinasOperativasReporte(real.get("id_punto"), s.get("id_estado_maquina"));
        if (!rem.isEmpty()) m.marcarRemisionComoUsada(rem, idOrden, idTec);
        m.guardarRepuestosJson(idOrden, jsonRepuestos);

        Map<String, Object> cols = new LinkedHashMap<>();
        cols.put("hora_salida", salida.format(F.YMDHMS));
        cols.put("paso_actual", TERMINADO);
        actualizar(idOrden, cols);
        return fallido ? "Servicio fallido registrado." : "Servicio terminado.";
    }
}
