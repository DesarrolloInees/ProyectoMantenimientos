package co.inees.mantenimientos.modulos.reportes;

import java.util.List;
import java.util.Locale;
import java.util.Map;

import co.inees.mantenimientos.core.Conv;
import co.inees.mantenimientos.core.PdfMarca;

/**
 * Port de app/views/reportes/reporteTiposDiaGenerar.php (V-11.03): A4 horizontal, escala 0.8, pie «Documento
 * Confidencial». Misma información que el PHP, con la línea gráfica de la marca (banda azul noche, Archivo).
 */
final class PlantillaTiposDiaPdf {

    private PlantillaTiposDiaPdf() {
    }

    private static String nf(Object n) {
        return String.format(Locale.US, "%,d", Conv.toLong(n));
    }

    /** round($x, 1) de PHP mostrado como PHP (sin ".0"). */
    static String pct1(double v) {
        double r = Math.round(v * 10) / 10.0;
        return r == Math.floor(r) ? String.valueOf((long) r) : String.valueOf(r);
    }

    private static int entero(Map<String, ?> m, String k) {
        return m == null ? 0 : Conv.toInt(m.get(k));
    }

    @SuppressWarnings("unchecked")
    static String render(Map<String, Object> resumen, List<Map<String, Object>> dias, PdfMarca marca, String rango, String nombreTecnico) {
        var matriz = (Map<String, Map<String, Map<String, Integer>>>) resumen.get("matriz");
        var totalesDia = (Map<String, Map<String, Integer>>) resumen.get("totalesDia");
        var totalPorTecnico = (Map<String, Map<String, Integer>>) resumen.get("totalPorTecnico");
        var totalPorCategoria = (Map<String, Integer>) resumen.get("totalPorCategoria");
        var tecnicosCat = (Map<String, List<String>>) resumen.get("tecnicos");
        var soporte = (Map<String, Map<String, Integer>>) resumen.get("soporte");
        var totalDiaTecnico = (Map<String, Map<String, Integer>>) resumen.get("totalDiaTecnico");
        var tecnicosOrdenados = (List<String>) resumen.get("tecnicosOrdenados");
        int totalServicios = Conv.toInt(resumen.get("totalServicios"));
        int totalConSoporte = Conv.toInt(resumen.get("totalConSoporte"));
        String pctGlobal = totalServicios > 0 ? pct1((totalConSoporte / (double) totalServicios) * 100) : "0";

        StringBuilder s = new StringBuilder(60_000);
        s.append("<!DOCTYPE html><html lang=\"es\"><head>").append(marca.cabeza("Reporte de Tipos de Servicio por Día")).append(marca.tailwind())
                .append(marca.pagina("A4 landscape", "DOCUMENTO CONFIDENCIAL", rango))
                .append("""
                <style>
                thead { display: table-header-group; }
                tr, .bloque { page-break-inside: avoid; break-inside: avoid; }
                table { border-collapse: collapse; }
                </style></head><body class="mx mx-zoom text-slate-800">
                """);

        // ENCABEZADO
        String meta = "<div>Período</div><div class=\"mx-meta-grande\">" + Conv.h(rango) + "</div><div style=\"margin-top:1.6mm\">Generado el "
                + ReporteTecnicoController.ahora() + "<br>"
                + (nombreTecnico.isEmpty() ? "Todos los técnicos" : "Técnico: " + Conv.h(nombreTecnico)) + "<br>Documento confidencial</div>";
        s.append(marca.banda(marca.logoInees(), false, "Tipos de servicio por día",
                "Reporte por rango de fechas · Servicios de cada tipo por técnico y por día · Validación de conexión remota (soporte remoto)", meta));

        // KPIs GENERALES
        String[][] kpis = { { "Total servicios", nf(totalServicios), "text-slate-800" }, { "Con soporte remoto", nf(totalConSoporte), "text-emerald-700" },
                { "% diligenciado", pctGlobal + "%", "text-blue-700" } };
        s.append("<div class=\"grid grid-cols-3 gap-3 mt-5 bloque\">");
        for (String[] k : kpis) {
            s.append("<div class=\"border rounded-xl p-3.5 border-slate-200 bg-white\"><div class=\"text-[8.5px] uppercase font-bold tracking-wide text-slate-500 leading-none mb-1.5\">")
                    .append(k[0]).append("</div><div class=\"text-2xl font-black ").append(k[2]).append(" leading-none\">").append(k[1]).append("</div></div>");
        }
        s.append("</div>");

        // REPORTE 1: una tabla por cada tipo de servicio
        for (String[] c : ReporteTiposDiaController.CATEGORIAS) {
            String cat = c[0];
            List<String> tecs = tecnicosCat.getOrDefault(cat, List.of());
            if (tecs.isEmpty()) continue;
            int totalCat = Conv.toInt(totalPorCategoria.get(cat));
            String pctCat = totalServicios > 0 ? pct1((totalCat / (double) totalServicios) * 100) : "0";

            s.append("<div class=\"mt-5 bloque\"><div class=\"rounded-xl border border-slate-200 overflow-hidden\">")
                    .append("<div class=\"px-4 py-2 flex justify-between items-center bg-white border-b border-slate-200\" style=\"border-left: 6px solid ").append(c[2]).append(";\">")
                    .append("<span class=\"text-[10px] font-black uppercase tracking-wider text-slate-800\">Gráfica de tipo de servicio: ").append(Conv.h(c[1])).append("</span>")
                    .append("<span class=\"text-[9px] font-bold text-slate-500\">Total: ").append(nf(totalCat));
            if (totalServicios > 0) s.append(" · ").append(pctCat).append("% del total general");
            s.append("</span></div>")
                    .append("<div class=\"px-4 py-1 text-[7.5px] text-slate-500 bg-slate-50 border-b border-slate-200\">")
                    .append("Celda: % sobre el total de servicios del día de cada técnico. ")
                    .append("Columna TOTAL y fila TOTAL DÍA: participación sobre el total de este tipo de servicio (ambas suman 100%).</div>");

            s.append("<table class=\"w-full text-[8.5px] text-center\"><thead class=\"bg-slate-800 text-white\"><tr>")
                    .append("<th class=\"px-2 py-1.5 text-left uppercase tracking-wider text-[8px]\">Técnico</th>");
            for (var d : dias) s.append("<th class=\"px-1 py-1.5 text-[8px] border-l border-white/10\">").append(d.get("dia")).append("</th>");
            s.append("<th class=\"px-2 py-1.5 text-[8px] border-l border-white/30\">TOTAL</th></tr></thead><tbody class=\"divide-y divide-slate-100\">");

            for (String tec : tecs) {
                Map<String, Integer> fila = matriz.get(cat).get(tec);
                s.append("<tr><td class=\"px-2 py-1 text-left font-bold text-slate-700\">").append(Conv.h(tec)).append("</td>");
                for (var d : dias) {
                    String f = Conv.str(d.get("fecha"));
                    int v = entero(fila, f);
                    int totTecDia = entero(totalDiaTecnico.get(tec), f);
                    s.append("<td class=\"px-1 py-1 ").append(v > 0 ? "font-bold text-slate-800" : "text-slate-300").append("\">").append(v);
                    if (v > 0) s.append("<span class=\"block text-[6.5px] font-normal text-slate-400\">")
                            .append(totTecDia > 0 ? pct1((v / (double) totTecDia) * 100) : "0").append("%</span>");
                    s.append("</td>");
                }
                int totTecTipo = entero(totalPorTecnico.get(cat), tec);
                s.append("<td class=\"px-2 py-1 font-black text-slate-900\">").append(totTecTipo)
                        .append("<span class=\"block text-[6.5px] font-normal text-slate-400\">")
                        .append(totalCat > 0 ? pct1((totTecTipo / (double) totalCat) * 100) : "0").append("%</span></td></tr>");
            }
            s.append("</tbody><tfoot><tr class=\"bg-slate-50 font-bold text-slate-700 border-t border-slate-200\"><td class=\"px-2 py-1 text-left\">TOTAL DÍA</td>");
            for (var d : dias) {
                int vt = entero(totalesDia.get(cat), Conv.str(d.get("fecha")));
                s.append("<td class=\"px-1 py-1\">").append(vt);
                if (vt > 0) s.append("<span class=\"block text-[6.5px] font-normal text-slate-400\">")
                        .append(totalCat > 0 ? pct1((vt / (double) totalCat) * 100) : "0").append("%</span>");
                s.append("</td>");
            }
            s.append("<td class=\"px-2 py-1\">").append(nf(totalCat)).append("<span class=\"block text-[6.5px] font-normal text-slate-400\">100%</span></td>")
                    .append("</tr></tfoot></table></div></div>");
        }

        // REPORTE 2: validación conexión remota (soporte remoto)
        s.append("<div class=\"mt-5 bloque\"><div class=\"rounded-xl border border-slate-200 overflow-hidden\">")
                .append("<div class=\"px-4 py-2 flex justify-between items-center bg-slate-800 text-white\">")
                .append("<span class=\"text-[10px] font-black uppercase tracking-wider\">Validación conexión remota (soporte remoto)</span>")
                .append("<span class=\"text-[9px] font-bold\">").append(nf(totalConSoporte)).append(" de ").append(nf(totalServicios)).append(" (").append(pctGlobal)
                .append("%)</span></div><table class=\"w-full text-[9px] text-center\"><thead class=\"bg-slate-100 text-slate-600\"><tr>")
                .append("<th class=\"px-3 py-1.5 text-left uppercase tracking-wider text-[8px]\">Técnico</th>")
                .append("<th class=\"px-3 py-1.5 text-[8px] uppercase\">Total Servicios</th>")
                .append("<th class=\"px-3 py-1.5 text-[8px] uppercase\">Con Soporte Remoto</th>")
                .append("<th class=\"px-3 py-1.5 text-[8px] uppercase\">Sin Soporte</th>")
                .append("<th class=\"px-3 py-1.5 text-[8px] uppercase\">% Diligenciado</th>")
                .append("</tr></thead><tbody class=\"divide-y divide-slate-100\">");
        for (String tec : tecnicosOrdenados) {
            Map<String, Integer> sp = soporte.get(tec);
            int tot = entero(sp, "total"), con = entero(sp, "con");
            s.append("<tr><td class=\"px-3 py-1 text-left font-bold text-slate-700\">").append(Conv.h(tec)).append("</td>")
                    .append("<td class=\"px-3 py-1\">").append(tot).append("</td>")
                    .append("<td class=\"px-3 py-1 font-bold text-emerald-700\">").append(con).append("</td>")
                    .append("<td class=\"px-3 py-1 text-slate-500\">").append(Math.max(0, tot - con)).append("</td>")
                    .append("<td class=\"px-3 py-1\">").append(tot > 0 ? pct1((con / (double) tot) * 100) : "0").append("%</td></tr>");
        }
        s.append("</tbody><tfoot><tr class=\"bg-slate-50 font-black text-slate-800 border-t border-slate-200\">")
                .append("<td class=\"px-3 py-1.5 text-left\">TOTAL</td>")
                .append("<td class=\"px-3 py-1.5\">").append(nf(totalServicios)).append("</td>")
                .append("<td class=\"px-3 py-1.5 text-emerald-700\">").append(nf(totalConSoporte)).append("</td>")
                .append("<td class=\"px-3 py-1.5\">").append(nf(Math.max(0, totalServicios - totalConSoporte))).append("</td>")
                .append("<td class=\"px-3 py-1.5\">").append(pctGlobal).append("%</td>")
                .append("</tr></tfoot></table></div></div>");

        s.append("</body></html>");
        return s.toString();
    }
}
