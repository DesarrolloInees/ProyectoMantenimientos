package co.inees.mantenimientos.modulos.reportes;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;

import co.inees.mantenimientos.core.Conv;
import co.inees.mantenimientos.core.Db;
import co.inees.mantenimientos.core.Descarga;
import co.inees.mantenimientos.core.F;
import co.inees.mantenimientos.core.Pdf;
import co.inees.mantenimientos.core.PdfMarca;
import co.inees.mantenimientos.core.Req;
import co.inees.mantenimientos.core.ResumenTiposServicio;

/**
 * Port de reporteTiposDiaControlador.php (V-11.03): tipos de servicio por día (una tabla y una gráfica por tipo, con
 * una fila por técnico y una columna por día) y validación de conexión remota (servicios con ordenes_servicio.soporte_remoto
 * diligenciado, por técnico). Usa los mismos datos del Reporte Técnico (generarReporteServicios).
 */
@RestController
@RequestMapping("/api/reporteTiposDia")
public class ReporteTiposDiaController {

    /**
     * Categorías de {@link ResumenTiposServicio}, en el orden del PHP. Los colores son los de la marca que ya usa el
     * PDF del Reporte Técnico para cada tipo (el PHP usa «los mismos colores del R. Técnico»).
     */
    static final List<String[]> CATEGORIAS = List.of(
            new String[] { "basico", "Preventivo Básico", "#0b5591" },
            new String[] { "profundo", "Preventivo Profundo", "#c8782a" },
            new String[] { "correctivo", "Correctivo", "#368aba" },
            new String[] { "fallido", "Fallido", "#c2362b" },
            new String[] { "nueva_arquitectura", "Nueva Arquitectura", "#4ba844" },
            new String[] { "otros", "Otros", "#c7d0d9" });

    private final Db db;
    private final Pdf pdf;
    private final PdfMarca marca;
    private final ReporteTecnicoController reporteTecnico;

    public ReporteTiposDiaController(Db db, Pdf pdf, PdfMarca marca, ReporteTecnicoController reporteTecnico) {
        this.db = db;
        this.pdf = pdf;
        this.marca = marca;
        this.reporteTecnico = reporteTecnico;
    }

    // ================================================================ VISTA WEB

    @RequestMapping(params = "accion=index", method = { RequestMethod.GET, RequestMethod.POST })
    public Map<String, Object> index(Req req) {
        Map<String, Object> filtros = new LinkedHashMap<>();
        filtros.put("id_tecnico", "");
        filtros.put("fecha_inicio", F.hoy().substring(0, 8) + "01");
        filtros.put("fecha_fin", F.hoy());
        String mensaje = "";
        List<Map<String, Object>> datos = List.of();
        List<Map<String, Object>> dias = List.of();
        Map<String, Object> resumen = resumenVacio();
        String nombreTecnicoFiltro = "";
        List<Map<String, Object>> tecnicos = listaTecnicos();

        if (req.isPost()) {
            String idTec = req.str("id_tecnico", "");
            String ini = req.str("fecha_inicio", ""), fin = req.str("fecha_fin", "");
            filtros.put("id_tecnico", idTec);
            if (!ini.isEmpty() && !fin.isEmpty()) {
                if (fin.compareTo(ini) < 0) {
                    String t = ini;
                    ini = fin;
                    fin = t;
                }
                filtros.put("fecha_inicio", ini);
                filtros.put("fecha_fin", fin);
                datos = reporteTecnico.generarReporteServicios(idTec, ini, fin);
                dias = diasDelRango(ini, fin);
                resumen = construirResumen(datos, dias);
                if (datos.isEmpty()) mensaje = "No se encontraron servicios en ese rango de fechas.";
                nombreTecnicoFiltro = nombreTecnico(tecnicos, idTec);
            } else {
                filtros.put("fecha_inicio", ini);
                filtros.put("fecha_fin", fin);
                mensaje = "Por favor selecciona el rango de fechas.";
            }
        }

        Map<String, Object> r = new LinkedHashMap<>();
        r.put("titulo", "Tipos de Servicio por Día");
        r.put("filtros", filtros);
        r.put("listaTecnicos", tecnicos);
        r.put("categorias", categoriasJson());
        r.put("dias", dias);
        r.put("resumen", resumen);
        r.put("hayDatos", !datos.isEmpty());
        r.put("consultado", req.isPost());
        r.put("nombreTecnicoFiltro", nombreTecnicoFiltro);
        r.put("mensaje", mensaje);
        return r;
    }

    // ================================================================ PDF

    @GetMapping(params = "accion=generarPDF")
    public ResponseEntity<?> generarPDF(Req req) {
        String ini = req.str("fecha_inicio", F.hoy().substring(0, 8) + "01");
        String fin = req.str("fecha_fin", F.hoy());
        String idTec = req.str("id_tecnico", "");
        if (!ini.matches("\\d{4}-\\d{2}-\\d{2}")) ini = F.hoy().substring(0, 8) + "01";
        if (!fin.matches("\\d{4}-\\d{2}-\\d{2}")) fin = F.hoy();
        if (fin.compareTo(ini) < 0) {
            String t = ini;
            ini = fin;
            fin = t;
        }
        List<Map<String, Object>> datos = reporteTecnico.generarReporteServicios(idTec, ini, fin);
        List<Map<String, Object>> dias = diasDelRango(ini, fin);
        Map<String, Object> resumen = construirResumen(datos, dias);
        String nombreTec = Conv.empty(idTec) ? "" : nombreTecnico(listaTecnicos(), idTec);
        String rango = F.dmy(ini) + " al " + F.dmy(fin);
        String html = PlantillaTiposDiaPdf.render(resumen, dias, marca, rango, nombreTec);
        try {
            byte[] contenido = pdf.generar(html);
            DateTimeFormatter dmy = DateTimeFormatter.ofPattern("dd-MM-yyyy");
            String nombre = "Reporte_Tipos_Por_Dia_" + LocalDate.parse(ini).format(dmy) + "_al_" + LocalDate.parse(fin).format(dmy) + ".pdf";
            return Descarga.pdf(contenido, nombre, true);
        } catch (Exception e) {
            return Descarga.html("<h1>Error generando PDF de Tipos por Día</h1><p>" + Conv.h(e.getMessage()) + "</p>");
        }
    }

    // ================================================================ DATOS

    private List<Map<String, Object>> listaTecnicos() {
        return db.list("SELECT id_tecnico, nombre_tecnico FROM tecnico WHERE estado = 1 ORDER BY nombre_tecnico ASC");
    }

    private static String nombreTecnico(List<Map<String, Object>> tecnicos, String idTec) {
        if (Conv.empty(idTec)) return "";
        for (var t : tecnicos) if (Conv.str(t.get("id_tecnico")).equals(idTec)) return Conv.str(t.get("nombre_tecnico"));
        return "";
    }

    static List<Map<String, Object>> categoriasJson() {
        List<Map<String, Object>> l = new ArrayList<>();
        for (String[] c : CATEGORIAS) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("clave", c[0]);
            m.put("titulo", c[1]);
            m.put("color", c[2]);
            l.add(m);
        }
        return l;
    }

    /** Estructura base del resumen (sin datos). */
    static Map<String, Object> resumenVacio() {
        Map<String, Object> r = new LinkedHashMap<>();
        Map<String, Object> matriz = new LinkedHashMap<>(), totalesDia = new LinkedHashMap<>(), totalPorTecnico = new LinkedHashMap<>(),
                totalPorCategoria = new LinkedHashMap<>(), tecnicos = new LinkedHashMap<>();
        for (String[] c : CATEGORIAS) {
            matriz.put(c[0], new LinkedHashMap<String, Map<String, Integer>>());
            totalesDia.put(c[0], new LinkedHashMap<String, Integer>());
            totalPorTecnico.put(c[0], new LinkedHashMap<String, Integer>());
            totalPorCategoria.put(c[0], 0);
            tecnicos.put(c[0], new ArrayList<String>());
        }
        r.put("matriz", matriz); // [categoria][tecnico][fecha] => cantidad
        r.put("totalesDia", totalesDia); // [categoria][fecha] => cantidad
        r.put("totalPorTecnico", totalPorTecnico); // [categoria][tecnico] => cantidad
        r.put("totalPorCategoria", totalPorCategoria); // [categoria] => cantidad
        r.put("tecnicos", tecnicos); // [categoria] => técnicos con datos, en el orden personalizado
        r.put("soporte", new LinkedHashMap<String, Map<String, Integer>>()); // [tecnico] => {total, con}
        r.put("totalDiaTecnico", new LinkedHashMap<String, Map<String, Integer>>()); // [tecnico][fecha] => todos los tipos
        r.put("totalDiaGeneral", new LinkedHashMap<String, Integer>()); // [fecha] => todos los técnicos
        r.put("tecnicosOrdenados", new ArrayList<String>());
        r.put("totalServicios", 0);
        r.put("totalConSoporte", 0);
        return r;
    }

    /** Construye las matrices del reporte a partir del listado de servicios (construirResumen() del PHP). */
    @SuppressWarnings("unchecked")
    static Map<String, Object> construirResumen(List<Map<String, Object>> datos, List<Map<String, Object>> dias) {
        Map<String, Object> r = resumenVacio();
        var matriz = (Map<String, Map<String, Map<String, Integer>>>) r.get("matriz");
        var totalesDia = (Map<String, Map<String, Integer>>) r.get("totalesDia");
        var totalPorTecnico = (Map<String, Map<String, Integer>>) r.get("totalPorTecnico");
        var totalPorCategoria = (Map<String, Integer>) r.get("totalPorCategoria");
        var tecnicosCat = (Map<String, List<String>>) r.get("tecnicos");
        var soporte = (Map<String, Map<String, Integer>>) r.get("soporte");
        var totalDiaTecnico = (Map<String, Map<String, Integer>>) r.get("totalDiaTecnico");
        var totalDiaGeneral = (Map<String, Integer>) r.get("totalDiaGeneral");

        // Días sin servicios quedan en 0.
        for (String[] c : CATEGORIAS) for (var d : dias) totalesDia.get(c[0]).put(Conv.str(d.get("fecha")), 0);
        for (var d : dias) totalDiaGeneral.put(Conv.str(d.get("fecha")), 0);

        int totalServicios = 0, totalConSoporte = 0;
        for (var it : datos) {
            String tec = !Conv.empty(it.get("nombre_tecnico")) ? Conv.str(it.get("nombre_tecnico")).trim() : "Sin Nombre";
            String fv = Conv.str(it.get("fecha_visita"));
            String fecha = !fv.isEmpty() ? fv.substring(0, Math.min(10, fv.length())) : "";
            String cat = ResumenTiposServicio.clasificar(it.get("tipo_mantenimiento"));
            if (!matriz.containsKey(cat)) cat = "otros";

            // 1. Matriz por tipo / técnico / día
            if (!matriz.get(cat).containsKey(tec)) {
                matriz.get(cat).put(tec, new LinkedHashMap<>());
                totalPorTecnico.get(cat).put(tec, 0);
                tecnicosCat.get(cat).add(tec);
            }
            matriz.get(cat).get(tec).merge(fecha, 1, Integer::sum);
            totalPorTecnico.get(cat).merge(tec, 1, Integer::sum);
            totalesDia.get(cat).merge(fecha, 1, Integer::sum);
            totalPorCategoria.merge(cat, 1, Integer::sum);

            // Denominadores de los porcentajes por día
            totalDiaTecnico.computeIfAbsent(tec, k -> new LinkedHashMap<>()).merge(fecha, 1, Integer::sum);
            totalDiaGeneral.merge(fecha, 1, Integer::sum);

            // 2. Soporte remoto (validación de conexión remota)
            Map<String, Integer> sop = soporte.computeIfAbsent(tec, k -> {
                Map<String, Integer> m = new LinkedHashMap<>();
                m.put("total", 0);
                m.put("con", 0);
                return m;
            });
            sop.merge("total", 1, Integer::sum);
            if (!Conv.str(it.get("soporte_remoto")).trim().isEmpty()) {
                sop.merge("con", 1, Integer::sum);
                totalConSoporte++;
            }
            totalServicios++;
        }

        List<String> ordenados = ReporteTecnicoController.ordenarTecnicos(new ArrayList<>(soporte.keySet()));
        r.put("tecnicosOrdenados", ordenados);
        // Técnicos de cada tipo en el mismo orden personalizado (array_intersect del PHP).
        for (String[] c : CATEGORIAS) {
            List<String> conDatos = tecnicosCat.get(c[0]);
            tecnicosCat.put(c[0], new ArrayList<>(ordenados.stream().filter(conDatos::contains).toList()));
        }
        r.put("totalServicios", totalServicios);
        r.put("totalConSoporte", totalConSoporte);
        return r;
    }

    /** Días del rango (fecha + número del día del mes), como máximo 370. */
    static List<Map<String, Object>> diasDelRango(String inicio, String fin) {
        List<Map<String, Object>> dias = new ArrayList<>();
        LocalDate a, b;
        try {
            a = LocalDate.parse(inicio);
            b = LocalDate.parse(fin);
        } catch (Exception e) {
            return dias;
        }
        int guarda = 0;
        while (!a.isAfter(b) && guarda < 370) {
            Map<String, Object> d = new LinkedHashMap<>();
            d.put("fecha", a.toString());
            d.put("dia", a.getDayOfMonth());
            dias.add(d);
            a = a.plusDays(1);
            guarda++;
        }
        return dias;
    }
}
