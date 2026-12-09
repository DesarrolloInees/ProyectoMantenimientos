package co.inees.mantenimientos.modulos.orden;

import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import co.inees.mantenimientos.core.Archivos;
import co.inees.mantenimientos.core.Conv;
import co.inees.mantenimientos.core.Db;
import co.inees.mantenimientos.core.F;
import co.inees.mantenimientos.core.Pdf;
import co.inees.mantenimientos.core.PdfMarca;
import co.inees.mantenimientos.core.Req;
import co.inees.mantenimientos.modulos.tecnico.VerificacionMaquina;

/**
 * Port de app/helpers/servicioPdfGenerator.php + app/views/orden/plantillaPdfServicio.php
 * + las consultas de serviciosPdfModelo.php usadas por el PDF.
 */
@Component
public class ServicioPdfGenerator {

    private static final Logger log = LoggerFactory.getLogger(ServicioPdfGenerator.class);
    private static final String PIXEL = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

    private final Db db;
    private final Pdf pdf;
    private final Archivos archivos;
    private final PdfMarca marca;
    private String css;

    public ServicioPdfGenerator(Db db, Pdf pdf, Archivos archivos, PdfMarca marca) {
        this.db = db;
        this.pdf = pdf;
        this.archivos = archivos;
        this.marca = marca;
    }

    public record Resultado(boolean ok, String error, String nombreArchivo, byte[] contenido, Map<String, Object> datos) {
    }

    // ================================================================ CONSULTAS (serviciosPdfModelo)

    public Map<String, Object> obtenerDatosCompletosOrden(int idOrden) {
        try {
            return db.one("""
                    SELECT
                        o.id_ordenes_servicio, o.numero_remision, o.fecha_visita,
                        o.hora_entrada, o.hora_salida, o.tiempo_servicio,
                        o.actividades_realizadas as observaciones, o.tiene_novedad, o.detalle_novedad,
                        t.nombre_tecnico,
                        t.ruta_firma,
                        COALESCE(c_directo.nombre_cliente, c_maq.nombre_cliente, 'SIN CLIENTE') as nombre_cliente,
                        COALESCE(p_directo.nombre_punto, p_maq.nombre_punto, 'SIN PUNTO') as nombre_punto,
                        COALESCE(d_directo.nombre_delegacion, d_maq.nombre_delegacion, 'SIN ASIGNAR') as delegacion,
                        m.device_id,
                        tm.nombre_tipo_maquina,
                        tman.nombre_completo as tipo_servicio,
                        em.nombre_estado as estado_maquina,
                        cal.nombre_calificacion,
                        osc.numero_maquina,
                        osc.serial_maquina,
                        osc.serial_router,
                        osc.serial_ups,
                        osc.pendientes,
                        osc.administrador_punto,
                        osc.celular_encargado,
                        em_ini.nombre_estado as estado_inicial,
                        CASE
                            WHEN o.id_modalidad = 1 THEN 'URBANO'
                            WHEN o.id_modalidad = 2 THEN 'INTERURBANO'
                            ELSE 'NO DEFINIDO'
                        END as modalidad
                    FROM ordenes_servicio o
                    LEFT JOIN tecnico t ON o.id_tecnico = t.id_tecnico
                    LEFT JOIN maquina m ON o.id_maquina = m.id_maquina
                    LEFT JOIN tipo_maquina tm ON m.id_tipo_maquina = tm.id_tipo_maquina
                    LEFT JOIN tipo_mantenimiento tman ON o.id_tipo_mantenimiento = tman.id_tipo_mantenimiento
                    LEFT JOIN estado_maquina em ON o.id_estado_maquina = em.id_estado
                    LEFT JOIN calificacion_servicio cal ON o.id_calificacion = cal.id_calificacion
                    LEFT JOIN ordenes_servicio_complemento osc ON o.id_ordenes_servicio = osc.id_orden_servicio
                    LEFT JOIN estado_maquina em_ini ON osc.id_estado_inicial = em_ini.id_estado
                    LEFT JOIN punto p_maq ON m.id_punto = p_maq.id_punto
                    LEFT JOIN cliente c_maq ON p_maq.id_cliente = c_maq.id_cliente
                    LEFT JOIN delegacion d_maq ON p_maq.id_delegacion = d_maq.id_delegacion
                    LEFT JOIN punto p_directo ON o.id_punto = p_directo.id_punto
                    LEFT JOIN cliente c_directo ON o.id_cliente = c_directo.id_cliente
                    LEFT JOIN delegacion d_directo ON p_directo.id_delegacion = d_directo.id_delegacion
                    WHERE o.id_ordenes_servicio = :id""", "id", idOrden);
        } catch (Exception e) {
            log.error("Error obteniendo datos para PDF: {}", e.getMessage());
            return null;
        }
    }

    private List<Map<String, Object>> evidencias(int idOrden) {
        try {
            return db.list("""
                    SELECT tipo_evidencia, ruta_archivo, fecha_subida
                    FROM evidencia_servicio
                    WHERE id_orden_servicio = :id
                    ORDER BY
                        FIELD(tipo_evidencia, 'antes', 'componentes', 'despues'),
                        fecha_subida ASC""", "id", idOrden);
        } catch (Exception e) {
            return List.of();
        }
    }

    /** Registro en sitio del flujo guiado (orden_servicio_flujo). Null si el servicio no pasó por el flujo o la tabla no existe. */
    private Map<String, Object> flujo(int idOrden) {
        try {
            return db.one("""
                    SELECT fallido, hora_llegada, ingreso_5_min, hora_ingreso, fallido_validado_con, hora_inicio_intervencion,
                           fallas_reportadas, limpieza_realizada, registro_documental, soporte_contesto, hora_salida, datos
                    FROM orden_servicio_flujo
                    WHERE id_orden_servicio = :id AND hora_salida IS NOT NULL""", "id", idOrden);
        } catch (Exception e) {
            return null;
        }
    }

    private List<Map<String, Object>> novedades(int idOrden) {
        try {
            return db.list("""
                    SELECT tn.nombre_novedad
                    FROM orden_servicio_novedad osn
                    INNER JOIN tipo_novedad tn ON osn.id_tipo_novedad = tn.id_tipo_novedad
                    WHERE osn.id_orden_servicio = :id""", "id", idOrden);
        } catch (Exception e) {
            return List.of();
        }
    }

    private List<Map<String, Object>> repuestos(int idOrden) {
        try {
            return db.list("""
                    SELECT r.nombre_repuesto, osr.origen, osr.cantidad
                    FROM orden_servicio_repuesto osr
                    INNER JOIN repuesto r ON osr.id_repuesto = r.id_repuesto
                    WHERE osr.id_orden_servicio = :id""", "id", idOrden);
        } catch (Exception e) {
            return List.of();
        }
    }

    public String obtenerParametro(String clave) {
        try {
            Map<String, Object> r = db.one("SELECT valor FROM parametros WHERE clave = :c", "c", clave);
            return r == null ? null : Conv.str(r.get("valor"));
        } catch (Exception e) {
            return null;
        }
    }

    /** puedeVerOrden(): rol 4 (Prosegur) sólo ve órdenes con más de N meses. */
    public boolean puedeVerOrden(int idOrden, int idRol, int meses) {
        if (idRol != 4 || meses <= 0) return true;
        try {
            Map<String, Object> o = db.one("SELECT fecha_visita FROM ordenes_servicio WHERE id_ordenes_servicio = :id", "id", idOrden);
            if (o == null || Conv.empty(o.get("fecha_visita"))) return false;
            java.time.LocalDate fv = java.time.LocalDate.parse(Conv.str(o.get("fecha_visita")).substring(0, 10));
            return !fv.atStartOfDay().isAfter(java.time.LocalDateTime.now().minusMonths(meses));
        } catch (Exception e) {
            return false;
        }
    }

    // ================================================================ GENERACIÓN

    public Resultado generarPdf(int idOrden, Map<String, Object> datosOrden) {
        Map<String, Object> d = datosOrden != null ? datosOrden : obtenerDatosCompletosOrden(idOrden);
        if (d == null) return new Resultado(false, "La orden no existe.", null, null, null);
        try {
            String html = renderizar(d, evidencias(idOrden), novedades(idOrden), repuestos(idOrden), flujo(idOrden));
            byte[] contenido = pdf.generar(html);
            return new Resultado(true, null, construirNombreArchivo(d, idOrden), contenido, d);
        } catch (Exception e) {
            log.error("Error generando PDF de orden {}: {}", idOrden, e.getMessage());
            return new Resultado(false, String.valueOf(e.getMessage()), null, null, null);
        }
    }

    public String construirNombreArchivo(Map<String, Object> d, Object idOrden) {
        Object rem = d.get("numero_remision") != null ? d.get("numero_remision") : idOrden;
        String punto = limpiarSegmento(Conv.str(d.get("nombre_punto")), "Sin_Punto");
        String fecha = !Conv.empty(d.get("fecha_visita")) ? Conv.str(d.get("fecha_visita")).substring(0, 10) : F.hoy();
        return String.join("_", "Servicio", limpiarSegmento(Conv.str(rem), "Sin_Remision"), punto, fecha) + ".pdf";
    }

    public String construirRutaRelativa(Map<String, Object> d, String nombreArchivo, boolean incluirDelegacion, boolean incluirTecnico) {
        StringBuilder sb = new StringBuilder();
        if (incluirDelegacion) {
            Object del = d.get("nombre_delegacion") != null ? d.get("nombre_delegacion") : d.get("delegacion");
            sb.append(limpiarSegmento(Conv.str(del), "SIN_DELEGACION")).append('/');
        }
        if (incluirTecnico) sb.append(limpiarSegmento(Conv.str(d.get("nombre_tecnico")), "SIN_TECNICO")).append('/');
        return sb.append(nombreArchivo).toString();
    }

    public static String limpiarSegmento(String texto, String fallback) {
        String t = texto == null ? "" : texto.trim();
        if (t.isEmpty()) return fallback;
        // iconv ASCII//TRANSLIT//IGNORE
        t = Normalizer.normalize(t, Normalizer.Form.NFD).replaceAll("\\p{M}", "").replaceAll("[^\\x00-\\x7F]", "");
        t = t.replaceAll("[<>:\"/\\\\|?*\\x00-\\x1F]", "_");
        t = t.replaceAll("\\s+", "_");
        t = t.replaceAll("_+", "_");
        t = trimChars(t, "._-");
        if (t.length() > 90) t = t.substring(0, 90);
        t = trimChars(t, "._-");
        return t.isEmpty() ? fallback : t;
    }

    private static String trimChars(String s, String chars) {
        int a = 0, b = s.length();
        while (a < b && chars.indexOf(s.charAt(a)) >= 0) a++;
        while (b > a && chars.indexOf(s.charAt(b - 1)) >= 0) b--;
        return s.substring(a, b);
    }

    private String css() {
        if (css == null) {
            try (var in = new ClassPathResource("plantillas/servicio-pdf.css").getInputStream()) {
                css = new String(in.readAllBytes(), StandardCharsets.UTF_8);
            } catch (Exception e) {
                css = "";
            }
        }
        return css;
    }

    /** Ruta física de la evidencia: app/ + (desde 'uploads/') */
    private String rutaLimpia(String rutaBD) {
        String r = rutaBD == null ? "" : rutaBD;
        int pos = r.indexOf("uploads/");
        return pos >= 0 ? r.substring(pos) : r.replaceAll("^/+", "");
    }

    private static String o(Object v, String def) {
        String s = Conv.str(v);
        return s.isEmpty() || "0".equals(s) ? def : Conv.h(s);
    }

    private static String h(Object v) {
        return Conv.h(Conv.str(v));
    }

    private static String horaDe(Object fechaHora, String siNo) {
        String t = Conv.str(fechaHora);
        return t.length() >= 16 ? t.substring(11, 16) : siNo;
    }

    /** Cronología del servicio en el punto: llegada, ingreso, intervención, salida, limpieza, soporte y fallas. */
    private String registroEnSitio(Map<String, Object> f) {
        boolean fallido = Conv.toInt(f.get("fallido")) == 1;
        String cinco = f.get("ingreso_5_min") == null ? "" : Conv.toInt(f.get("ingreso_5_min")) == 1 ? " · en 5 min" : " · después de 5 min";
        String soporte = f.get("soporte_contesto") == null ? "No registrado"
                : Conv.toInt(f.get("soporte_contesto")) == 1 ? "Contestó" : "Sin respuesta en 15 min";
        String[][] celdas = {
                { "Llegada al Punto", horaDe(f.get("hora_llegada"), "N/A") },
                { "Ingreso al Punto", f.get("hora_ingreso") == null ? "Sin ingreso" : horaDe(f.get("hora_ingreso"), "N/A") + cinco },
                { "Inicio Intervención", horaDe(f.get("hora_inicio_intervencion"), "No hubo") },
                { "Salida del Punto", horaDe(f.get("hora_salida"), "N/A") },
                { "Limpieza / Registro Documental", fallido ? "No aplica"
                        : (Conv.toInt(f.get("limpieza_realizada")) == 1 ? "Sí" : "No") + " / " + (Conv.toInt(f.get("registro_documental")) == 1 ? "Sí" : "No") },
                { "Soporte Remoto Prosegur", soporte } };
        StringBuilder s = new StringBuilder("<section class=\"sv-bloque no-break\"><div class=\"sv-bloque-cab\"><h3>Registro en Sitio</h3>");
        if (fallido) s.append("<span class=\"mx-chip ambar\">Servicio fallido</span>");
        s.append("</div><div class=\"sv-equipos\">");
        for (String[] c : celdas) {
            s.append("<div class=\"sv-equipo\"><span class=\"mx-etiqueta\">").append(c[0]).append("</span><span class=\"sv-equipo-valor\">")
                    .append(Conv.h(c[1])).append("</span></div>");
        }
        s.append("</div>");
        if (fallido && !Conv.empty(f.get("fallido_validado_con"))) {
            s.append("<div class=\"sv-texto\"><span class=\"mx-etiqueta\">Fallido Validado Con</span><p>").append(h(f.get("fallido_validado_con"))).append("</p></div>");
        }
        Object datos = Req.jsonDecode(Conv.str(f.get("datos")));
        String verif = datos instanceof Map<?, ?> m ? VerificacionMaquina.resumen(Conv.map(m.get("verif"))) : "";
        if (!verif.isEmpty()) {
            s.append("<div class=\"sv-texto\"><span class=\"mx-etiqueta\">Verificación de la Máquina</span><p>").append(Conv.h(verif)).append("</p></div>");
        }
        if (!Conv.empty(f.get("fallas_reportadas"))) {
            s.append("<div class=\"sv-texto\"><span class=\"mx-etiqueta\">Fallas Verificadas o Reportadas por el Cliente</span><p>")
                    .append(h(f.get("fallas_reportadas"))).append("</p></div>");
        }
        return s.append("</section>").toString();
    }

    private String renderizar(Map<String, Object> d, List<Map<String, Object>> evidencias, List<Map<String, Object>> novedades,
            List<Map<String, Object>> repuestos, Map<String, Object> flujo) {
        String fecha = F.dmy(d.get("fecha_visita"));
        String rem = h(d.get("numero_remision"));
        StringBuilder s = new StringBuilder(40_000);
        s.append("<!DOCTYPE html><html lang=\"es\"><head>").append(marca.cabeza("Reporte de Servicio #" + Conv.str(d.get("numero_remision"))))
                .append("<style>").append(css()).append("</style>").append(marca.pagina("A4", null, null)).append("</head><body class=\"mx\">");

        // ENCABEZADO: banda de la marca con el logo que ya llevaba el reporte (Transbank)
        s.append(marca.banda(marca.logoTransbank(), true, "Reporte Técnico de Servicio", null,
                "<div class=\"mx-meta-grande\">Remisión #" + rem + "</div><div>Fecha: <b>" + fecha + "</b></div>"));

        // CLIENTE + EJECUCIÓN
        s.append("<div class=\"sv-dos no-break\"><section class=\"sv-panel\"><h2 class=\"sv-panel-titulo\">Datos del Cliente</h2>")
                .append("<p class=\"sv-cliente\">").append(h(d.get("nombre_cliente"))).append("</p>")
                .append("<div class=\"sv-linea\">").append(marca.icono("map-pin")).append("<span>").append(h(d.get("nombre_punto"))).append("</span></div>")
                .append("<div class=\"sv-linea\"><span>Delegación: <strong>").append(h(d.get("delegacion"))).append("</strong></span></div>")
                .append("<hr class=\"sv-separa\"><span class=\"mx-etiqueta\">Contacto en Sitio</span><div class=\"sv-linea\"><strong>")
                .append(o(d.get("administrador_punto"), "No registrado")).append("</strong>&nbsp;").append(marca.icono("phone")).append("<span>")
                .append(o(d.get("celular_encargado"), "N/A")).append("</span></div></section>");
        s.append("<section class=\"sv-panel\"><h2 class=\"sv-panel-titulo\">Ejecución del Servicio</h2><span class=\"mx-etiqueta\">Técnico Asignado</span>")
                .append("<p class=\"sv-tecnico\">").append(h(d.get("nombre_tecnico"))).append("</p><div class=\"sv-horas\">")
                .append("<div class=\"sv-hora\"><span class=\"mx-etiqueta\">Entrada</span><span class=\"sv-hora-valor\">").append(h(d.get("hora_entrada"))).append("</span></div>")
                .append("<div class=\"sv-hora\"><span class=\"mx-etiqueta\">Salida</span><span class=\"sv-hora-valor\">").append(h(d.get("hora_salida"))).append("</span></div>")
                .append("<div class=\"sv-hora\"><span class=\"mx-etiqueta\">Duración</span><span class=\"sv-hora-valor\">").append(h(d.get("tiempo_servicio"))).append("h</span></div>")
                .append("</div><hr class=\"sv-separa\"><span class=\"mx-etiqueta\">Calificación del Cliente</span><div style=\"margin-top:1.2mm\"><span class=\"mx-chip verde\">")
                .append(o(d.get("nombre_calificacion"), "Pendiente")).append("</span></div></section></div>");

        // EQUIPOS
        s.append("<section class=\"sv-bloque no-break\"><div class=\"sv-bloque-cab\"><h3>Detalles de Equipos e Inventario</h3>")
                .append("<span class=\"mx-chip noche\">").append(h(d.get("tipo_servicio"))).append("</span></div><div class=\"sv-equipos\">");
        String[][] celdas = { { "Device ID", "device_id", "N/A" }, { "N° Máquina", "numero_maquina", "N/A" }, { "Tipo Máquina", "nombre_tipo_maquina", "N/E" },
                { "Serial Máquina", "serial_maquina", "N/A" }, { "Serial Router", "serial_router", "N/A" }, { "Serial UPS", "serial_ups", "N/A" } };
        for (String[] c : celdas) {
            s.append("<div class=\"sv-equipo\"><span class=\"mx-etiqueta\">").append(c[0]).append("</span><span class=\"sv-equipo-valor\">")
                    .append(o(d.get(c[1]), c[2])).append("</span></div>");
        }
        s.append("</div></section>");

        // REGISTRO EN SITIO (flujo guiado: solo servicios diligenciados paso a paso)
        if (flujo != null) s.append(registroEnSitio(flujo));

        // DIAGNÓSTICO
        s.append("<section class=\"sv-bloque\"><div class=\"sv-bloque-cab\"><h3>Diagnóstico y Mantenimiento</h3></div><div class=\"sv-estados no-break\">")
                .append("<div class=\"sv-estado\"><span class=\"mx-etiqueta\">Estado Inicial (Diagnóstico)</span><span class=\"sv-estado-valor\">")
                .append(o(d.get("estado_inicial"), "No registrado")).append("</span></div>")
                .append("<div class=\"sv-estado\"><span class=\"mx-etiqueta\">Estado Final de Operación</span><span class=\"sv-estado-valor verde\">")
                .append(h(d.get("estado_maquina"))).append("</span></div></div>")
                .append("<div class=\"sv-texto\"><span class=\"mx-etiqueta\">Actividades Realizadas</span><p>")
                .append(Conv.empty(d.get("observaciones")) ? "Sin observaciones registradas." : h(d.get("observaciones"))).append("</p></div>");
        if (!Conv.empty(d.get("pendientes"))) {
            s.append("<div class=\"sv-aviso no-break\"><div class=\"sv-aviso-titulo\">").append(marca.icono("triangle-alert"))
                    .append("Pendientes / Recomendaciones</div><p>").append(h(d.get("pendientes"))).append("</p></div>");
        }
        if (!novedades.isEmpty() || !Conv.empty(d.get("detalle_novedad"))) {
            s.append("<div class=\"sv-aviso rojo no-break\"><div class=\"sv-aviso-titulo\">").append(marca.icono("circle-alert")).append("Novedades Reportadas</div>");
            if (!novedades.isEmpty()) {
                s.append("<ul>");
                novedades.forEach(n -> s.append("<li>").append(h(n.get("nombre_novedad"))).append("</li>"));
                s.append("</ul>");
            }
            if (!Conv.empty(d.get("detalle_novedad"))) s.append("<p><strong>Detalle:</strong> ").append(h(d.get("detalle_novedad"))).append("</p>");
            s.append("</div>");
        }
        s.append("</section>");

        if (!repuestos.isEmpty()) {
            s.append("<section class=\"sv-bloque no-break\"><div class=\"sv-bloque-cab\"><h3>").append(marca.icono("settings")).append("Repuestos Utilizados</h3></div>")
                    .append("<table class=\"sv-tabla\"><thead><tr><th>Repuesto</th><th class=\"centro\">Cantidad</th><th class=\"centro\">Origen</th></tr></thead><tbody>");
            for (var r : repuestos) {
                String origen = Conv.str(r.get("origen"));
                s.append("<tr><td>").append(h(r.get("nombre_repuesto"))).append("</td><td class=\"centro\"><strong>").append(h(r.get("cantidad")))
                        .append("</strong></td><td class=\"centro\"><span class=\"mx-chip ").append("INEES".equalsIgnoreCase(origen) ? "verde" : "azul").append("\">")
                        .append(Conv.h(origen)).append("</span></td></tr>");
            }
            s.append("</tbody></table></section>");
        }

        // FIRMAS
        String firmaSrc = null;
        for (var e : evidencias) {
            if ("firma".equals(e.get("tipo_evidencia"))) {
                String u = pdf.dataUri("app/" + rutaLimpia(Conv.str(e.get("ruta_archivo"))));
                firmaSrc = u.isEmpty() ? null : u;
                break;
            }
        }
        String firmaTec = null;
        if (!Conv.empty(d.get("ruta_firma"))) {
            String u = pdf.dataUri("app/" + rutaLimpia(Conv.str(d.get("ruta_firma"))));
            firmaTec = u.isEmpty() ? null : u;
        }
        s.append("<div class=\"no-break\"><div class=\"sv-firmas\"><div class=\"sv-firma\"><div class=\"sv-firma-espacio\">");
        if (firmaTec != null) s.append("<img src=\"").append(firmaTec).append("\" alt=\"Firma Técnico\">");
        s.append("</div><div class=\"sv-firma-linea\"></div><div class=\"sv-firma-nombre\">").append(h(d.get("nombre_tecnico")))
                .append("</div><div class=\"sv-firma-rol\">Técnico de Servicio</div></div><div class=\"sv-firma\"><div class=\"sv-firma-espacio\">");
        if (firmaSrc != null) s.append("<img src=\"").append(firmaSrc).append("\" alt=\"Firma Cliente\">");
        s.append("</div><div class=\"sv-firma-linea\"></div><div class=\"sv-firma-nombre\">").append(o(d.get("administrador_punto"), "Responsable en Sitio"))
                .append("</div><div class=\"sv-firma-rol\">Recibido y Aprobado</div></div></div>")
                .append("<div class=\"sv-pie\"><span>INEES — Reporte Técnico de Servicio</span><b>Remisión #").append(rem)
                .append("</b><span>").append(fecha).append("</span></div></div>");

        // EVIDENCIA
        if (!evidencias.isEmpty()) {
            s.append("<section class=\"sv-evidencia\"><h2 class=\"mx-seccion\"><span>").append(marca.trazo()).append("Evidencia Fotográfica</span></h2>");
            Map<String, String> grupos = new LinkedHashMap<>();
            grupos.put("antes", "Antes del Servicio");
            grupos.put("remision", "Remisión");
            grupos.put("despues", "Después del Servicio");
            grupos.put("soporte", "Soporte Remoto sin Respuesta");
            for (var g : grupos.entrySet()) {
                List<Map<String, Object>> fotos = evidencias.stream().filter(e -> g.getKey().equals(e.get("tipo_evidencia"))).toList();
                if (fotos.isEmpty()) continue;
                s.append("<div class=\"sv-grupo\"><div class=\"sv-grupo-cab\"><span class=\"mx-chip noche sv-grupo-titulo\">").append(g.getValue()).append("</span><div class=\"sv-fotos\">");
                for (int k = 0; k < fotos.size(); k++) {
                    var f = fotos.get(k);
                    // la primera fila de fotos va pegada al rótulo; las demás, en su propia rejilla
                    if (k == 3) s.append("</div></div><div class=\"sv-fotos\" style=\"margin-top:3mm\">");
                    String rl = rutaLimpia(Conv.str(f.get("ruta_archivo")));
                    String src = pdf.dataUri("app/" + rl);
                    boolean falta = src.isEmpty();
                    s.append("<div class=\"sv-foto\"><img src=\"").append(falta ? PIXEL : src).append("\" alt=\"Evidencia\">");
                    if (falta) s.append("<div class=\"sv-foto-error\">Error: ").append(Conv.h(archivos.raiz().resolve("app").toString().replace('\\', '/') + "/" + rl)).append("</div>");
                    s.append("</div>");
                }
                s.append(fotos.size() > 3 ? "</div></div>" : "</div></div></div>");
            }
            s.append("</section>");
        } else {
            s.append("<div class=\"sv-sin-evidencia\">").append(marca.icono("camera")).append("No se adjuntaron evidencias fotográficas para este servicio.</div>");
        }
        s.append("</body></html>");
        return s.toString();
    }
}
