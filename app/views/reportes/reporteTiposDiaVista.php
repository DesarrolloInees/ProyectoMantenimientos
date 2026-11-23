<?php
// app/views/reportes/reporteTiposDiaVista.php
if (!defined('ENTRADA_PRINCIPAL')) {
    die("Acceso denegado.");
}

$pctSoporteGlobal = (!empty($resumen['totalServicios']))
    ? round(($resumen['totalConSoporte'] / $resumen['totalServicios']) * 100, 1)
    : 0;
?>

<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
<script src="https://cdn.sheetjs.com/xlsx-0.20.0/package/dist/xlsx.full.min.js"></script>
<link href="https://cdn.jsdelivr.net/npm/select2@4.1.0-rc.0/dist/css/select2.min.css" rel="stylesheet" />

<style>
    .select2-container .select2-selection--single {
        height: 42px !important;
        border: 1px solid #d1d5db !important;
        border-radius: 0.5rem !important;
        display: flex;
        align-items: center;
    }

    .select2-container--default .select2-selection--single .select2-selection__rendered {
        padding-left: 0.75rem;
        color: #374151;
    }

    .select2-container--default .select2-selection--single .select2-selection__arrow {
        height: 40px !important;
    }

    .tabla-matriz th,
    .tabla-matriz td {
        white-space: nowrap;
    }

    .tabla-matriz td.sticky {
        position: sticky;
        left: 0;
        z-index: 5;
    }
</style>

<div class="w-full px-4 md:px-6">
    <div class="bg-white p-6 rounded-xl shadow-md border border-gray-100 mb-8">
        <div class="mb-4 border-b pb-2 flex justify-between items-center flex-wrap gap-2">
            <div>
                <h1 class="text-2xl font-bold text-gray-800">
                    <i class="fas fa-calendar-days text-blue-600 mr-2"></i>
                    Tipos de Servicio por Día
                </h1>
                <p class="text-gray-500 text-sm">
                    Servicios de cada tipo por técnico y por día
                    &middot; Validación de conexión remota (soporte remoto).
                </p>
            </div>
            <?php if (!empty($datos)): ?>
                <div class="flex items-center gap-2 flex-wrap">
                    <button type="button" onclick="descargarPDF()"
                        class="bg-red-600 text-white px-4 py-2 rounded font-bold hover:bg-red-700 shadow flex items-center gap-2 transform hover:scale-105 transition">
                        <i class="fas fa-file-pdf"></i> PDF del Rango
                    </button>
                    <button type="button" onclick="exportarExcel()"
                        class="bg-green-600 text-white px-4 py-2 rounded font-bold hover:bg-green-700 shadow flex items-center gap-2 transform hover:scale-105 transition">
                        <i class="fas fa-file-excel"></i> Exportar Excel
                    </button>
                </div>
            <?php endif; ?>
        </div>

        <form action="<?= BASE_URL ?>reporteTiposDia" method="POST"
            class="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div class="md:col-span-1">
                <label class="block text-sm font-bold text-gray-700 mb-1">Técnico</label>
                <select name="id_tecnico" id="select_tecnico"
                    class="select2-search w-full border border-gray-300 rounded-lg">
                    <option value=""></option>
                    <?php foreach ($listaTecnicos as $t): ?>
                        <option value="<?= $t['id_tecnico'] ?>" <?= ($filtros['id_tecnico'] == $t['id_tecnico']) ? 'selected' : '' ?>>
                            <?= htmlspecialchars($t['nombre_tecnico']) ?>
                        </option>
                    <?php endforeach; ?>
                </select>
            </div>
            <div>
                <label class="block text-sm font-bold text-gray-700 mb-1">Desde</label>
                <input type="date" name="fecha_inicio" id="fecha_inicio" value="<?= $filtros['fecha_inicio'] ?>"
                    class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
            </div>
            <div>
                <label class="block text-sm font-bold text-gray-700 mb-1">Hasta</label>
                <input type="date" name="fecha_fin" id="fecha_fin" value="<?= $filtros['fecha_fin'] ?>"
                    class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
            </div>
            <div>
                <button type="submit"
                    class="w-full py-2 px-4 bg-blue-600 text-white font-bold rounded-lg shadow hover:bg-blue-700 transition-all">
                    <i class="fas fa-search mr-2"></i> Generar
                </button>
            </div>
        </form>
    </div>

    <?php if (!empty($mensaje)): ?>
        <div class="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-lg mb-6 text-sm font-medium">
            <i class="fas fa-circle-info mr-2"></i><?= htmlspecialchars($mensaje) ?>
        </div>
    <?php endif; ?>

    <?php if (!empty($datos)): ?>
        <?php
        $rangoTexto = date('d/m/Y', strtotime($filtros['fecha_inicio']))
            . ' al ' . date('d/m/Y', strtotime($filtros['fecha_fin']));
        ?>
        <!-- Tarjetas resumen -->
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div class="bg-blue-50 p-4 rounded-lg border border-blue-100">
                <p class="text-[11px] text-blue-600 font-bold uppercase">Total Servicios</p>
                <p class="text-2xl font-bold text-gray-800"><?= number_format($resumen['totalServicios']) ?></p>
            </div>
            <div class="bg-emerald-50 p-4 rounded-lg border border-emerald-100">
                <p class="text-[11px] text-emerald-600 font-bold uppercase">Con Soporte Remoto</p>
                <p class="text-2xl font-bold text-gray-800"><?= number_format($resumen['totalConSoporte']) ?></p>
            </div>
            <div class="bg-slate-50 p-4 rounded-lg border border-slate-200">
                <p class="text-[11px] text-slate-600 font-bold uppercase">% Diligenciado</p>
                <p class="text-2xl font-bold text-gray-800"><?= $pctSoporteGlobal ?>%</p>
            </div>
            <div class="bg-gray-50 p-4 rounded-lg border border-gray-200">
                <p class="text-[11px] text-gray-500 font-bold uppercase">Rango / Técnico</p>
                <p class="text-xs font-medium text-gray-800 mt-1"><?= $rangoTexto ?></p>
                <p class="text-xs text-gray-500"><?= !empty($nombreTecnicoFiltro) ? htmlspecialchars($nombreTecnicoFiltro) : 'Todos los técnicos' ?></p>
            </div>
        </div>

        <!-- REPORTE 1: una sección (gráfica + tabla) por cada tipo de servicio -->
        <?php foreach ($categorias as $cat => $cfg): ?>
            <?php
            $tecnicosCat = array_values(array_intersect($resumen['tecnicosOrdenados'], $resumen['tecnicos'][$cat]));
            $totalCat = (int)($resumen['totalPorCategoria'][$cat] ?? 0);
            $pctGlobalCat = (!empty($resumen['totalServicios']))
                ? round(($totalCat / $resumen['totalServicios']) * 100, 1)
                : 0;
            ?>
            <div class="bg-white rounded-xl shadow-md border border-gray-100 mb-8 overflow-hidden"
                style="border-top: 6px solid <?= $cfg['color'] ?>;">
                <div class="px-6 pt-5 flex justify-between items-center flex-wrap gap-2">
                    <h2 class="text-base md:text-lg font-bold text-gray-800 uppercase tracking-wide">
                        <i class="fas fa-chart-column mr-2" style="color: <?= $cfg['color'] ?>"></i>
                        Gráfica de tipo de servicio: <?= htmlspecialchars($cfg['titulo']) ?>
                    </h2>
                    <span class="text-xs font-bold px-3 py-1 rounded-full text-white"
                        style="background: <?= $cfg['color'] ?>;">
                        Total: <?= number_format($totalCat) ?>
                        <?php if (!empty($resumen['totalServicios'])): ?>
                            &middot; <?= $pctGlobalCat ?>% del total general
                        <?php endif; ?>
                    </span>
                </div>
                <p class="px-6 pt-2 text-[11px] text-gray-500">
                    Celda: % sobre el total de servicios del día de cada técnico.
                    Columna TOTAL y fila TOTAL DÍA: participación sobre el total de este tipo de servicio (ambas suman 100%).
                </p>

                <?php if (empty($tecnicosCat)): ?>
                    <p class="px-6 py-8 text-gray-400 text-sm italic">
                        <i class="fas fa-inbox mr-2"></i>Sin servicios de este tipo en el rango.
                    </p>
                <?php else: ?>
                    <div class="px-6 pt-4 relative h-64 w-full">
                        <canvas id="chartTipo_<?= $cat ?>"></canvas>
                    </div>
                    <div class="p-6 overflow-x-auto">
                        <table class="tabla-matriz w-full text-xs text-center border border-gray-200">
                            <thead>
                                <tr class="text-white" style="background: <?= $cfg['color'] ?>;">
                                    <th class="px-3 py-2 text-left sticky"
                                        style="background: <?= $cfg['color'] ?>;">Técnico</th>
                                    <?php foreach ($dias as $d): ?>
                                        <th class="px-2 py-2">Día <?= $d['dia'] ?></th>
                                    <?php endforeach; ?>
                                    <th class="px-2 py-2">TOTAL</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-gray-100">
                                <?php foreach ($tecnicosCat as $tec): ?>
                                    <tr class="hover:bg-gray-50">
                                        <td class="sticky bg-white px-3 py-2 text-left font-bold text-gray-700">
                                            <?= htmlspecialchars($tec) ?>
                                        </td>
                                        <?php foreach ($dias as $d): ?>
                                            <?php
                                            $v = (int)($resumen['matriz'][$cat][$tec][$d['fecha']] ?? 0);
                                            $totalTecDia = (int)($resumen['totalDiaTecnico'][$tec][$d['fecha']] ?? 0);
                                            $pctCelda = ($totalTecDia > 0) ? round(($v / $totalTecDia) * 100, 1) : 0;
                                            ?>
                                            <td class="px-2 py-2 <?= $v > 0 ? 'font-bold text-gray-800' : 'text-gray-300' ?>">
                                                <?= $v ?>
                                                <?php if ($v > 0): ?>
                                                    <span class="text-[9px] font-normal text-gray-400">(<?= $pctCelda ?>%)</span>
                                                <?php endif; ?>
                                            </td>
                                        <?php endforeach; ?>
                                        <?php
                                        $totalTecTipo = (int)($resumen['totalPorTecnico'][$cat][$tec] ?? 0);
                                        $pctTec = ($totalCat > 0) ? round(($totalTecTipo / $totalCat) * 100, 1) : 0;
                                        ?>
                                        <td class="px-2 py-2 font-extrabold text-gray-800">
                                            <?= $totalTecTipo ?>
                                            <span class="text-[9px] font-normal text-gray-400">(<?= $pctTec ?>%)</span>
                                        </td>
                                    </tr>
                                <?php endforeach; ?>
                            </tbody>
                            <tfoot>
                                <tr class="bg-gray-50 font-bold text-gray-700 border-t-2 border-gray-200">
                                    <td class="px-3 py-2 text-left">TOTAL DÍA</td>
                                    <?php foreach ($dias as $d): ?>
                                        <?php
                                        $vt = (int)($resumen['totalesDia'][$cat][$d['fecha']] ?? 0);
                                        $pctDia = ($totalCat > 0) ? round(($vt / $totalCat) * 100, 1) : 0;
                                        ?>
                                        <td class="px-2 py-2">
                                            <?= $vt ?>
                                            <?php if ($vt > 0): ?>
                                                <span class="text-[9px] font-normal text-gray-400">(<?= $pctDia ?>%)</span>
                                            <?php endif; ?>
                                        </td>
                                    <?php endforeach; ?>
                                    <td class="px-2 py-2">
                                        <?= number_format($totalCat) ?>
                                        <span class="text-[9px] font-normal text-gray-400">(100%)</span>
                                    </td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                <?php endif; ?>
            </div>
        <?php endforeach; ?>

        <!-- REPORTE 2: validación conexión remota (soporte remoto) -->
        <div class="bg-white rounded-xl shadow-md border border-gray-100 mb-8 overflow-hidden"
            style="border-top: 6px solid #0f172a;">
            <div class="px-6 pt-5 flex justify-between items-center flex-wrap gap-2">
                <h2 class="text-base md:text-lg font-bold text-gray-800 uppercase tracking-wide">
                    <i class="fas fa-headset mr-2 text-slate-800"></i>
                    Validación conexión remota (soporte remoto)
                </h2>
                <span class="text-xs font-bold px-3 py-1 rounded-full bg-slate-800 text-white">
                    <?= number_format($resumen['totalConSoporte']) ?> de
                    <?= number_format($resumen['totalServicios']) ?> (<?= $pctSoporteGlobal ?>%)
                </span>
            </div>
            <p class="px-6 pt-2 text-xs text-gray-500">
                Número de servicios en los que cada técnico diligenció el campo
                <b>"Soporte Remoto"</b> (persona con la que se validó la conexión remota),
                sobre el total de servicios del rango.
            </p>

            <div class="px-6 pt-4 relative h-72 w-full">
                <canvas id="chartSoporte"></canvas>
            </div>

            <div class="p-6 overflow-x-auto">
                <table class="w-full text-sm text-center border border-gray-200">
                    <thead class="bg-slate-800 text-white text-xs uppercase">
                        <tr>
                            <th class="px-3 py-2.5 text-left">Técnico</th>
                            <th class="px-3 py-2.5">Total Servicios</th>
                            <th class="px-3 py-2.5">Con Soporte Remoto</th>
                            <th class="px-3 py-2.5">Sin Soporte</th>
                            <th class="px-3 py-2.5">% Diligenciado</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-100">
                        <?php foreach ($resumen['tecnicosOrdenados'] as $tec): ?>
                            <?php
                            $tot = (int)($resumen['soporte'][$tec]['total'] ?? 0);
                            $con = (int)($resumen['soporte'][$tec]['con'] ?? 0);
                            $sin = max(0, $tot - $con);
                            $pct = ($tot > 0) ? round(($con / $tot) * 100, 1) : 0;
                            ?>
                            <tr class="hover:bg-gray-50">
                                <td class="px-3 py-2 text-left font-bold text-gray-700"><?= htmlspecialchars($tec) ?></td>
                                <td class="px-3 py-2"><?= $tot ?></td>
                                <td class="px-3 py-2 font-bold text-emerald-700"><?= $con ?></td>
                                <td class="px-3 py-2 text-gray-500"><?= $sin ?></td>
                                <td class="px-3 py-2">
                                    <div class="flex items-center gap-2 justify-center">
                                        <div class="w-24 h-2 bg-gray-100 rounded-full overflow-hidden">
                                            <div class="h-full rounded-full <?= $pct >= 70 ? 'bg-emerald-500' : ($pct >= 40 ? 'bg-amber-400' : 'bg-rose-500') ?>"
                                                style="width: <?= $pct ?>%"></div>
                                        </div>
                                        <span class="font-bold"><?= $pct ?>%</span>
                                    </div>
                                </td>
                            </tr>
                        <?php endforeach; ?>
                    </tbody>
                    <tfoot>
                        <tr class="bg-slate-50 font-extrabold text-slate-800 border-t-2 border-slate-200">
                            <td class="px-3 py-2.5 text-left">TOTAL</td>
                            <td class="px-3 py-2.5"><?= number_format($resumen['totalServicios']) ?></td>
                            <td class="px-3 py-2.5 text-emerald-700"><?= number_format($resumen['totalConSoporte']) ?></td>
                            <td class="px-3 py-2.5"><?= number_format(max(0, $resumen['totalServicios'] - $resumen['totalConSoporte'])) ?></td>
                            <td class="px-3 py-2.5"><?= $pctSoporteGlobal ?>%</td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>
    <?php elseif ($_SERVER['REQUEST_METHOD'] === 'POST'): ?>
        <div class="bg-white p-10 rounded-xl shadow-sm border border-gray-100 text-center text-gray-400">
            <i class="fas fa-chart-column text-4xl mb-3"></i>
            <p class="font-medium">No hay datos para mostrar con esos filtros.</p>
        </div>
    <?php endif; ?>
</div>

<script src="https://code.jquery.com/jquery-3.7.0.js"></script>
<script src="https://cdn.jsdelivr.net/npm/select2@4.1.0-rc.0/dist/js/select2.min.js"></script>
<script>
    // ═════ DATOS EMBEBIDOS DESDE PHP ═════
    const RS = {
        categorias: <?= json_encode($categorias, JSON_UNESCAPED_UNICODE) ?>,
        dias: <?= json_encode(array_map(function ($d) {
            return ['fecha' => $d['fecha'], 'label' => 'Día ' . $d['dia']];
        }, $dias), JSON_UNESCAPED_UNICODE) ?>,
        tecnicos: <?= json_encode($resumen['tecnicosOrdenados'], JSON_UNESCAPED_UNICODE) ?>,
        matriz: <?= json_encode($resumen['matriz'], JSON_UNESCAPED_UNICODE) ?>,
        totalPorTecnico: <?= json_encode($resumen['totalPorTecnico'], JSON_UNESCAPED_UNICODE) ?>,
        totalesDia: <?= json_encode($resumen['totalesDia'], JSON_UNESCAPED_UNICODE) ?>,
        totalPorCategoria: <?= json_encode($resumen['totalPorCategoria'], JSON_UNESCAPED_UNICODE) ?>,
        totalDiaTecnico: <?= json_encode($resumen['totalDiaTecnico'], JSON_UNESCAPED_UNICODE) ?>,
        totalDiaGeneral: <?= json_encode($resumen['totalDiaGeneral'], JSON_UNESCAPED_UNICODE) ?>,
        soporte: <?= json_encode($resumen['soporte'], JSON_UNESCAPED_UNICODE) ?>,
        totalServicios: <?= (int)$resumen['totalServicios'] ?>,
        totalConSoporte: <?= (int)$resumen['totalConSoporte'] ?>,
        filtros: <?= json_encode($filtros, JSON_UNESCAPED_UNICODE) ?>
    };

    const PALETA = ['#0ea5e9', '#6366f1', '#f59e0b', '#ef4444', '#14b8a6', '#6b7280',
        '#8b5cf6', '#ec4899', '#22c55e', '#eab308', '#f97316', '#06b6d4',
        '#a855f7', '#84cc16', '#475569', '#d946ef', '#10b981', '#f43f5e',
        '#3b82f6', '#71717a'];

    $(document).ready(function () {
        $('.select2-search').select2({
            width: '100%',
            placeholder: '-- Todos los Técnicos --',
            allowClear: true
        });

        inicializarGraficas();
    });

    // ═════ GRÁFICAS (una por cada tipo de servicio) ═════
    function inicializarGraficas() {
        if (typeof Chart === 'undefined') return;

        const labelsDias = RS.dias.map(d => d.label);

        Object.keys(RS.categorias).forEach(cat => {
            const canvas = document.getElementById('chartTipo_' + cat);
            if (!canvas) return;

            const tecnicosCat = RS.tecnicos.filter(tec => RS.matriz[cat] && RS.matriz[cat][tec]);

            const datasets = tecnicosCat.map((tec, i) => ({
                label: tec,
                data: RS.dias.map(d => (RS.matriz[cat][tec] && RS.matriz[cat][tec][d.fecha])
                    ? RS.matriz[cat][tec][d.fecha] : 0),
                backgroundColor: PALETA[i % PALETA.length],
                borderRadius: 3,
                maxBarThickness: 26
            }));

            new Chart(canvas, {
                type: 'bar',
                data: { labels: labelsDias, datasets: datasets },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: { mode: 'index', intersect: false },
                    plugins: {
                        legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 10 } } },
                        tooltip: {
                            callbacks: {
                                title: function (items) {
                                    const idx = items[0].dataIndex;
                                    return RS.dias[idx].label + ' (' + RS.dias[idx].fecha + ')';
                                }
                            }
                        }
                    },
                    scales: {
                        x: { grid: { display: false }, ticks: { font: { size: 10 } } },
                        y: { beginAtZero: true, ticks: { precision: 0 } }
                    }
                }
            });
        });

        // Gráfica de soporte remoto (validación de conexión remota)
        const canvasSup = document.getElementById('chartSoporte');
        if (canvasSup) {
            const con = RS.tecnicos.map(t => RS.soporte[t] ? RS.soporte[t].con : 0);
            const total = RS.tecnicos.map(t => RS.soporte[t] ? RS.soporte[t].total : 0);

            new Chart(canvasSup, {
                type: 'bar',
                data: {
                    labels: RS.tecnicos,
                    datasets: [
                        { label: 'Con soporte remoto', data: con, backgroundColor: '#0ea5e9', borderRadius: 4, maxBarThickness: 34 },
                        { label: 'Total servicios', data: total, backgroundColor: '#e2e8f0', borderRadius: 4, maxBarThickness: 34 }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 10 } } } },
                    scales: {
                        x: { grid: { display: false }, ticks: { font: { size: 10 } } },
                        y: { beginAtZero: true, ticks: { precision: 0 } }
                    }
                }
            });
        }
    }

    // ═════ PDF ═════
    function descargarPDF() {
        const fechaInicio = document.getElementById('fecha_inicio').value;
        const fechaFin = document.getElementById('fecha_fin').value;
        const tecnico = document.getElementById('select_tecnico').value;

        if (!fechaInicio || !fechaFin) {
            alert('Selecciona el rango de fechas.');
            return;
        }
        if (fechaFin < fechaInicio) {
            alert('La fecha Hasta no puede ser anterior a la fecha Desde.');
            return;
        }

        const url = `index.php?pagina=reporteTiposDia&accion=generarPDF` +
            `&fecha_inicio=${encodeURIComponent(fechaInicio)}` +
            `&fecha_fin=${encodeURIComponent(fechaFin)}` +
            `&id_tecnico=${encodeURIComponent(tecnico || '')}`;

        window.open(url, '_blank');
    }

    // ═════ EXCEL ═════
    function exportarExcel() {
        try {
            if (typeof XLSX === 'undefined') {
                alert('Error: Librería SheetJS no cargada.');
                return;
            }
            if (!RS.tecnicos || RS.tecnicos.length === 0) {
                alert('No hay datos para exportar.');
                return;
            }

            const workbook = XLSX.utils.book_new();
            const fechas = RS.dias.map(d => d.fecha);
            const etiquetasDias = RS.dias.map(d => 'Día ' + Number(d.fecha.slice(8, 10)));

            // ===== HOJA 1: TIPOS X DÍA (un bloque por cada tipo de servicio) =====
            const filas = [];
            Object.keys(RS.categorias).forEach(cat => {
                const tecnicosCat = RS.tecnicos.filter(tec => RS.matriz[cat] && RS.matriz[cat][tec]);
                if (tecnicosCat.length === 0) return;

                filas.push(['TIPO DE SERVICIO: ' + String(RS.categorias[cat].titulo).toUpperCase()]);
                filas.push(['TÉCNICO'].concat(etiquetasDias, ['TOTAL']));

                tecnicosCat.forEach(tec => {
                    const fila = [tec];
                    fechas.forEach(f => fila.push(RS.matriz[cat][tec][f] || 0));
                    fila.push(RS.totalPorTecnico[cat][tec] || 0);
                    filas.push(fila);

                    // Fila de porcentajes: % sobre el total de servicios DEL DÍA de ese técnico
                    const filaPct = ['% ' + tec];
                    fechas.forEach(f => {
                        const v = (RS.matriz[cat][tec] && RS.matriz[cat][tec][f]) ? RS.matriz[cat][tec][f] : 0;
                        const totalTecDia = (RS.totalDiaTecnico[tec] && RS.totalDiaTecnico[tec][f]) ? RS.totalDiaTecnico[tec][f] : 0;
                        filaPct.push((totalTecDia > 0 && v > 0)
                            ? (Math.round((v / totalTecDia) * 1000) / 10) + '%' : '');
                    });
                    const totalTipoTec = RS.totalPorTecnico[cat][tec] || 0;
                    const totalCat = RS.totalPorCategoria[cat] || 0;
                    filaPct.push(totalCat > 0
                        ? (Math.round((totalTipoTec / totalCat) * 1000) / 10) + '%' : '');
                    filas.push(filaPct);
                });

                const filaTot = ['TOTAL DÍA'];
                fechas.forEach(f => filaTot.push(RS.totalesDia[cat][f] || 0));
                filaTot.push(RS.totalPorCategoria[cat] || 0);
                filas.push(filaTot);

                // Fila % del día: participación de cada día sobre el total de este tipo
                const filaPctDia = ['% DEL DÍA'];
                fechas.forEach(f => {
                    const vt = RS.totalesDia[cat][f] || 0;
                    const totalTipo = RS.totalPorCategoria[cat] || 0;
                    filaPctDia.push((totalTipo > 0 && vt > 0)
                        ? (Math.round((vt / totalTipo) * 1000) / 10) + '%' : '');
                });
                filaPctDia.push((RS.totalPorCategoria[cat] || 0) > 0 ? '100%' : '');
                filas.push(filaPctDia);
                filas.push([]);
                filas.push([]);
            });

            const ws1 = XLSX.utils.aoa_to_sheet(filas);
            ws1['!cols'] = [{ wch: 30 }].concat(etiquetasDias.map(() => ({ wch: 6 })), [{ wch: 8 }]);
            XLSX.utils.book_append_sheet(workbook, ws1, 'TIPOS X DÍA');

            // ===== HOJA 2: SOPORTE REMOTO =====
            const filas2 = [['TÉCNICO', 'TOTAL SERVICIOS', 'CON SOPORTE REMOTO', 'SIN SOPORTE', '% DILIGENCIADO']];
            RS.tecnicos.forEach(tec => {
                const info = RS.soporte[tec] || { total: 0, con: 0 };
                const pct = info.total > 0 ? Math.round((info.con / info.total) * 1000) / 10 : 0;
                filas2.push([tec, info.total, info.con, Math.max(0, info.total - info.con), pct + '%']);
            });
            const pctGlobal = RS.totalServicios > 0
                ? Math.round((RS.totalConSoporte / RS.totalServicios) * 1000) / 10 : 0;
            filas2.push(['TOTAL', RS.totalServicios, RS.totalConSoporte,
                Math.max(0, RS.totalServicios - RS.totalConSoporte), pctGlobal + '%']);

            const ws2 = XLSX.utils.aoa_to_sheet(filas2);
            ws2['!cols'] = [{ wch: 30 }, { wch: 16 }, { wch: 20 }, { wch: 14 }, { wch: 16 }];
            XLSX.utils.book_append_sheet(workbook, ws2, 'SOPORTE REMOTO');

            const fIni = (RS.filtros.fecha_inicio || '').replace(/-/g, '');
            const fFin = (RS.filtros.fecha_fin || '').replace(/-/g, '');
            XLSX.writeFile(workbook, `Reporte_Tipos_Por_Dia_${fIni}_${fFin}.xlsx`);
        } catch (error) {
            console.error('Error al generar Excel:', error);
            alert('Ocurrió un error al generar el Excel: ' + error.message);
        }
    }
</script>
