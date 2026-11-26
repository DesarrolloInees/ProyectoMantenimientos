package co.inees.mantenimientos.modulos.reportes;

import java.util.List;
import java.util.Map;

import co.inees.mantenimientos.core.Conv;
import co.inees.mantenimientos.core.PdfMarca;

/** Port de app/views/reportes/reporteRepuestosGenerar.php (Browsershot: A4 horizontal, escala 0.8, pie con página). */
final class PlantillaRepuestosPdf {

    private PlantillaRepuestosPdf() {
    }

    private static String h(Object o) {
        return Conv.h(Conv.str(o));
    }

    private static String miles(Object n) {
        return String.format(java.util.Locale.US, "%,d", Conv.toLong(n));
    }

    static String render(Map<String, Object> kpis, List<Map<String, Object>> consolidado, Map<String, List<Map<String, Object>>> porTecnico, String fechaReporte,
            PdfMarca marca) {
        int mitad = (int) Math.ceil(consolidado.size() / 2.0);
        List<Map<String, Object>> izq = consolidado.subList(0, mitad), der = consolidado.subList(mitad, consolidado.size());
        StringBuilder s = new StringBuilder(60_000);
        s.append("<!DOCTYPE html><html lang=\"es\"><head>").append(marca.cabeza("Reporte de Repuestos")).append(marca.tailwind())
                .append(marca.pagina("A4 landscape", "CONTROL DE INVENTARIO", "Generado: " + fechaReporte)).append("""
                <style>
                .page-break { page-break-after: always; break-after: page; }
                .avoid-break { page-break-inside: avoid; break-inside: avoid; }
                .card-wrapper { display: block; width: 100%; box-sizing: border-box; margin-bottom: 1.5rem; }
                .card { background-color: white; border-radius: 12px; border: 1px solid #e0e6ec; padding: 24px; }
                .tecnico-page { width: 100% !important; page-break-after: always; break-after: page; }
                .repuestos-grid { column-count: 3; column-gap: 1.5rem; width: 100%; }
                .repuesto-item { break-inside: avoid; page-break-inside: avoid; margin-bottom: 0.5rem; padding: 0.4rem 0.3rem; border-bottom: 1px solid #e0e6ec; display: flex; justify-content: space-between; align-items: center; }
                </style></head><body class="mx mx-zoom text-slate-800">
                """);

        s.append(marca.banda(marca.logoInees(), false, "Reporte de Inventario", "Estado actual del stock asignado a técnicos en campo.",
                "<div>Corte al:</div><div><b>" + Conv.h(fechaReporte) + "</b></div>"));

        String[][] k = { { "bg-blue-50", "text-blue-600", marca.icono("package"), "Total Piezas Asignadas", miles(kpis.get("total_piezas")), "text-slate-500", "text-slate-800", "" },
                { "bg-emerald-50", "text-emerald-600", marca.icono("hard-hat"), "Técnicos con Stock", h(Conv.toInt(kpis.get("tecnicos_con_stock"))), "text-slate-500", "text-slate-800", "" },
                { "bg-blue-50", "text-blue-600", marca.icono("tag"), "Referencias Activas", h(Conv.toInt(kpis.get("referencias_distintas"))), "text-slate-500", "text-slate-800", "" },
                { "bg-rose-50", "text-rose-700", marca.icono("triangle-alert"), "Repuestos Agotados", h(Conv.toInt(kpis.get("repuestos_agotados"))), "text-rose-700", "text-rose-700",
                        "" } };
        s.append("<div class=\"grid grid-cols-4 gap-4 mb-6 avoid-break\">");
        for (String[] x : k) {
            s.append("<div class=\"bg-white p-4 rounded-xl border border-slate-200 flex items-center gap-4").append(x[7]).append("\">")
                    .append("<div class=\"w-12 h-12 rounded-xl ").append(x[0]).append(" flex items-center justify-center ").append(x[1]).append(" text-xl\">").append(x[2])
                    .append("</div><div><p class=\"text-[10px] uppercase font-bold ").append(x[5]).append("\">").append(x[3]).append("</p>")
                    .append("<p class=\"text-2xl font-black ").append(x[6]).append("\">").append(x[4]).append("</p></div></div>");
        }
        s.append("</div>");

        s.append("<div class=\"card-wrapper\"><div class=\"card\"><h3 class=\"mx-seccion border-b border-slate-200 pb-2 mb-4\"><span>").append(marca.trazo()).append("Consolidado Global de Repuestos en Calle</span></h3><div class=\"flex flex-row gap-6\">");
        for (List<Map<String, Object>> lado : List.of(izq, der)) {
            s.append("<div class=\"w-1/2\"><table class=\"w-full text-xs text-left\"><thead class=\"bg-slate-800 text-white font-semibold uppercase tracking-wide text-[9px]\"><tr>")
                    .append("<th class=\"py-2 px-3 rounded-tl-lg\">Repuesto</th><th class=\"py-2 px-3 text-center\">Ref.</th><th class=\"py-2 px-3 text-center\">Técnicos</th><th class=\"py-2 px-3 text-right rounded-tr-lg\">Cantidad Total</th>")
                    .append("</tr></thead><tbody class=\"divide-y divide-slate-100\">");
            for (var it : lado) {
                s.append("<tr class=\"avoid-break hover:bg-slate-50\"><td class=\"py-1.5 px-3 font-medium text-slate-700\">").append(h(it.get("nombre_repuesto")))
                        .append("</td><td class=\"py-1.5 px-3 text-center text-[10px] text-slate-500\">").append(Conv.empty(it.get("codigo_referencia")) ? "N/A" : h(it.get("codigo_referencia")))
                        .append("</td><td class=\"py-1.5 px-3 text-center\"><span class=\"bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[10px]\">").append(h(it.get("tecnicos_lo_tienen")))
                        .append("</span></td><td class=\"py-1.5 px-3 text-right font-black text-indigo-600\">").append(h(it.get("total_asignado"))).append("</td></tr>");
            }
            s.append("</tbody></table></div>");
        }
        s.append("</div></div><div class=\"page-break\"></div>");

        s.append("<div class=\"card-wrapper\"><h3 class=\"mx-seccion mb-4\" style=\"font-size:15pt\"><span>").append(marca.trazo()).append("Desglose por Técnico</span></h3>");
        for (var e : porTecnico.entrySet()) {
            List<Map<String, Object>> reps = e.getValue();
            long totalTec = reps.stream().mapToLong(r -> Conv.toLong(r.get("cantidad_actual"))).sum();
            s.append("<div class=\"tecnico-page w-full\" style=\"page-break-after: always; break-after: page;\">")
                    .append("<div class=\"bg-white border border-slate-200 rounded-xl p-4 mb-4 flex justify-between items-center\"><div class=\"flex items-center gap-3\">")
                    .append("<div class=\"w-9 h-9 rounded-lg bg-slate-800 flex items-center justify-center text-white text-base\">").append(marca.icono("hard-hat")).append("</div><div>")
                    .append("<h3 class=\"text-xl font-semibold text-blue-800 tracking-tight\">").append(Conv.h(e.getKey())).append("</h3>")
                    .append("<p class=\"text-[10px] text-slate-500 font-medium\">Inventario asignado en campo</p></div></div><div class=\"flex items-center gap-3\">")
                    .append("<span class=\"text-xs bg-indigo-50 text-indigo-700 border border-indigo-100 px-3 py-1 rounded-md font-bold\">").append(reps.size()).append(" Referencias</span>")
                    .append("<span class=\"text-xs bg-slate-100 text-slate-700 border border-slate-200 px-3 py-1 rounded-md font-black\">Total Piezas: ").append(totalTec).append("</span>")
                    .append("</div></div><div class=\"repuestos-grid\" style=\"column-count: 3; column-gap: 1.5rem; width: 100%;\">");
            for (var r : reps) {
                String color = Conv.toLong(r.get("cantidad_actual")) > 0 ? "text-emerald-600" : "text-rose-500";
                s.append("<div class=\"repuesto-item\" style=\"break-inside: avoid; page-break-inside: avoid; margin-bottom: 0.5rem; padding: 0.4rem 0.3rem; border-bottom: 1px solid #f1f5f9; display: flex; justify-content: space-between; align-items: center;\">")
                        .append("<div style=\"flex: 1;\"><div class=\"font-medium text-slate-700 text-[10px] leading-tight\">").append(h(r.get("nombre_repuesto"))).append("</div>");
                if (!Conv.empty(r.get("codigo_referencia"))) s.append("<div class=\"text-[8px] text-slate-500 font-mono\">Ref: ").append(h(r.get("codigo_referencia"))).append("</div>");
                s.append("</div><div class=\"ml-2 whitespace-nowrap\"><span class=\"font-bold px-2 py-0.5 rounded text-[10px] ").append(color).append("\">").append(h(r.get("cantidad_actual")))
                        .append("</span></div></div>");
            }
            s.append("</div></div>");
        }
        s.append("</div></div></body></html>");
        return s.toString();
    }
}
