<?php
// app/views/reportes/reporteTiposDiaGenerar.php
// Genera el PDF (Chromium/Browsershot) del reporte de Tipos por Día + Soporte Remoto.
// Variables esperadas del controlador:
//   $logoBase64, $fechaIso, $fechaFinIso, $nombreTecnicoFiltro, $categorias, $dias, $resumen
$rangoTxt = date('d/m/Y', strtotime($fechaIso)) . ' al ' . date('d/m/Y', strtotime($fechaFinIso));
$pctGlobal = ($resumen['totalServicios'] > 0)
    ? round(($resumen['totalConSoporte'] / $resumen['totalServicios']) * 100, 1)
    : 0;
?>
<!DOCTYPE html>
<html lang="es">

<head>
    <meta charset="UTF-8">
    <title>Reporte de Tipos de Servicio por Día</title>

    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;700;800;900&display=swap" rel="stylesheet">

    <style>
        body {
            font-family: 'Inter', sans-serif;
            background-color: #ffffff;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
        }

        @page {
            size: A4 landscape;
            margin: 10mm;
        }

        thead {
            display: table-header-group;
        }

        tr,
        .bloque {
            page-break-inside: avoid;
            break-inside: avoid;
        }

        table {
            border-collapse: collapse;
        }
    </style>
</head>

<body class="text-slate-800">

    <!-- ENCABEZADO CORPORATIVO -->
    <div class="bloque relative border-t-[10px] border-blue-600 rounded-xl overflow-hidden shadow-sm border border-slate-200">
        <div class="absolute inset-y-0 right-0 w-1/3 bg-gradient-to-l from-blue-50 to-transparent"></div>

        <div class="relative flex items-center justify-between px-8 py-6">
            <div class="flex items-center gap-6">
                <?php if (!empty($logoBase64)): ?>
                    <img src="<?= $logoBase64 ?>" class="h-20 w-auto object-contain" alt="Logo Empresa">
                <?php endif; ?>

                <div>
                    <div class="text-[9px] font-black uppercase tracking-[4px] text-blue-600 mb-1">
                        Reporte por Rango de Fechas
                    </div>
                    <h1 class="text-3xl font-black text-slate-800 leading-none tracking-tight">
                        TIPOS DE SERVICIO <span class="text-blue-600">POR DÍA</span>
                    </h1>
                    <p class="text-[11px] text-slate-500 mt-2 font-medium">
                        Servicios de cada tipo por técnico y por día · Validación de conexión remota (soporte remoto)
                    </p>
                </div>
            </div>

            <div class="text-right">
                <div class="inline-block bg-blue-600 text-white px-5 py-2.5 rounded-lg shadow">
                    <div class="text-[9px] uppercase tracking-widest opacity-80 leading-none mb-1">Período</div>
                    <div class="text-base font-black leading-none"><?= $rangoTxt ?></div>
                </div>
                <div class="mt-3 text-[10px] text-slate-400 font-medium leading-tight">
                    Generado el <?= date('d/m/Y H:i') ?><br>
                    <?= !empty($nombreTecnicoFiltro) ? 'Técnico: ' . htmlspecialchars($nombreTecnicoFiltro) : 'Todos los técnicos' ?><br>
                    Documento confidencial
                </div>
            </div>
        </div>
    </div>

    <!-- KPIs GENERALES -->
    <div class="grid grid-cols-3 gap-3 mt-5 bloque">
        <div class="border rounded-xl p-3.5 border-blue-200 bg-blue-50">
            <div class="text-[8.5px] uppercase font-black tracking-wide text-blue-600 leading-none mb-1.5">
                Total Servicios
            </div>
            <div class="text-2xl font-black text-slate-800 leading-none"><?= number_format($resumen['totalServicios']) ?></div>
        </div>
        <div class="border rounded-xl p-3.5 border-emerald-200 bg-emerald-50">
            <div class="text-[8.5px] uppercase font-black tracking-wide text-emerald-600 leading-none mb-1.5">
                Con Soporte Remoto
            </div>
            <div class="text-2xl font-black text-slate-800 leading-none"><?= number_format($resumen['totalConSoporte']) ?></div>
        </div>
        <div class="border rounded-xl p-3.5 border-slate-200 bg-slate-50">
            <div class="text-[8.5px] uppercase font-black tracking-wide text-slate-500 leading-none mb-1.5">
                % Diligenciado
            </div>
            <div class="text-2xl font-black text-slate-800 leading-none"><?= $pctGlobal ?>%</div>
        </div>
    </div>

    <!-- REPORTE 1: una tabla por cada tipo de servicio -->
    <?php foreach ($categorias as $cat => $cfg): ?>
        <?php
        $tecnicosCat = array_values(array_intersect($resumen['tecnicosOrdenados'], $resumen['tecnicos'][$cat]));
        if (empty($tecnicosCat)) {
            continue;
        }
        $totalCat = (int)($resumen['totalPorCategoria'][$cat] ?? 0);
        $pctGlobalCat = (!empty($resumen['totalServicios']))
            ? round(($totalCat / $resumen['totalServicios']) * 100, 1)
            : 0;
        ?>
        <div class="mt-5 bloque">
            <div class="rounded-xl border border-slate-200 overflow-hidden">
                <div class="px-4 py-2 flex justify-between items-center text-white"
                    style="background: <?= $cfg['color'] ?>;">
                    <span class="text-[10px] font-black uppercase tracking-wider">
                        Gráfica de tipo de servicio: <?= htmlspecialchars($cfg['titulo']) ?>
                    </span>
                    <span class="text-[9px] font-bold">Total: <?= number_format($totalCat) ?><?php if (!empty($resumen['totalServicios'])): ?> &middot; <?= $pctGlobalCat ?>% del total general<?php endif; ?></span>
                </div>
                <div class="px-4 py-1 text-[7.5px] text-slate-500 bg-slate-50 border-b border-slate-200">
                    Celda: % sobre el total de servicios del día de cada técnico.
                    Columna TOTAL y fila TOTAL DÍA: participación sobre el total de este tipo de servicio (ambas suman 100%).
                </div>

                <table class="w-full text-[8.5px] text-center">
                    <thead class="bg-slate-800 text-white">
                        <tr>
                            <th class="px-2 py-1.5 text-left uppercase tracking-wider text-[8px]">Técnico</th>
                            <?php foreach ($dias as $d): ?>
                                <th class="px-1 py-1.5 text-[8px] border-l border-white/10"><?= $d['dia'] ?></th>
                            <?php endforeach; ?>
                            <th class="px-2 py-1.5 text-[8px] border-l border-white/30">TOTAL</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        <?php foreach ($tecnicosCat as $tec): ?>
                            <tr>
                                <td class="px-2 py-1 text-left font-bold text-slate-700"><?= htmlspecialchars($tec) ?></td>
                                <?php foreach ($dias as $d): ?>
                                    <?php
                                    $v = (int)($resumen['matriz'][$cat][$tec][$d['fecha']] ?? 0);
                                    $totalTecDia = (int)($resumen['totalDiaTecnico'][$tec][$d['fecha']] ?? 0);
                                    $pctCelda = ($totalTecDia > 0) ? round(($v / $totalTecDia) * 100, 1) : 0;
                                    ?>
                                    <td class="px-1 py-1 <?= $v > 0 ? 'font-bold text-slate-800' : 'text-slate-300' ?>">
                                        <?= $v ?>
                                        <?php if ($v > 0): ?>
                                            <span class="block text-[6.5px] font-normal text-slate-400"><?= $pctCelda ?>%</span>
                                        <?php endif; ?>
                                    </td>
                                <?php endforeach; ?>
                                <?php
                                $totalTecTipo = (int)($resumen['totalPorTecnico'][$cat][$tec] ?? 0);
                                $pctTec = ($totalCat > 0) ? round(($totalTecTipo / $totalCat) * 100, 1) : 0;
                                ?>
                                <td class="px-2 py-1 font-black text-slate-900">
                                    <?= $totalTecTipo ?>
                                    <span class="block text-[6.5px] font-normal text-slate-400"><?= $pctTec ?>%</span>
                                </td>
                            </tr>
                        <?php endforeach; ?>
                    </tbody>
                    <tfoot>
                        <tr class="bg-slate-50 font-bold text-slate-700 border-t border-slate-200">
                            <td class="px-2 py-1 text-left">TOTAL DÍA</td>
                            <?php foreach ($dias as $d): ?>
                                <?php
                                $vt = (int)($resumen['totalesDia'][$cat][$d['fecha']] ?? 0);
                                $pctDia = ($totalCat > 0) ? round(($vt / $totalCat) * 100, 1) : 0;
                                ?>
                                <td class="px-1 py-1">
                                    <?= $vt ?>
                                    <?php if ($vt > 0): ?>
                                        <span class="block text-[6.5px] font-normal text-slate-400"><?= $pctDia ?>%</span>
                                    <?php endif; ?>
                                </td>
                            <?php endforeach; ?>
                            <td class="px-2 py-1">
                                <?= number_format($totalCat) ?>
                                <span class="block text-[6.5px] font-normal text-slate-400">100%</span>
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>
    <?php endforeach; ?>

    <!-- REPORTE 2: validación conexión remota (soporte remoto) -->
    <div class="mt-5 bloque">
        <div class="rounded-xl border border-slate-200 overflow-hidden">
            <div class="px-4 py-2 flex justify-between items-center bg-slate-800 text-white">
                <span class="text-[10px] font-black uppercase tracking-wider">
                    Validación conexión remota (soporte remoto)
                </span>
                <span class="text-[9px] font-bold">
                    <?= number_format($resumen['totalConSoporte']) ?> de
                    <?= number_format($resumen['totalServicios']) ?> (<?= $pctGlobal ?>%)
                </span>
            </div>

            <table class="w-full text-[9px] text-center">
                <thead class="bg-slate-100 text-slate-600">
                    <tr>
                        <th class="px-3 py-1.5 text-left uppercase tracking-wider text-[8px]">Técnico</th>
                        <th class="px-3 py-1.5 text-[8px] uppercase">Total Servicios</th>
                        <th class="px-3 py-1.5 text-[8px] uppercase">Con Soporte Remoto</th>
                        <th class="px-3 py-1.5 text-[8px] uppercase">Sin Soporte</th>
                        <th class="px-3 py-1.5 text-[8px] uppercase">% Diligenciado</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    <?php foreach ($resumen['tecnicosOrdenados'] as $tec): ?>
                        <?php
                        $tot = (int)($resumen['soporte'][$tec]['total'] ?? 0);
                        $con = (int)($resumen['soporte'][$tec]['con'] ?? 0);
                        $pct = ($tot > 0) ? round(($con / $tot) * 100, 1) : 0;
                        ?>
                        <tr>
                            <td class="px-3 py-1 text-left font-bold text-slate-700"><?= htmlspecialchars($tec) ?></td>
                            <td class="px-3 py-1"><?= $tot ?></td>
                            <td class="px-3 py-1 font-bold text-emerald-700"><?= $con ?></td>
                            <td class="px-3 py-1 text-slate-500"><?= max(0, $tot - $con) ?></td>
                            <td class="px-3 py-1"><?= $pct ?>%</td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
                <tfoot>
                    <tr class="bg-slate-50 font-black text-slate-800 border-t border-slate-200">
                        <td class="px-3 py-1.5 text-left">TOTAL</td>
                        <td class="px-3 py-1.5"><?= number_format($resumen['totalServicios']) ?></td>
                        <td class="px-3 py-1.5 text-emerald-700"><?= number_format($resumen['totalConSoporte']) ?></td>
                        <td class="px-3 py-1.5"><?= number_format(max(0, $resumen['totalServicios'] - $resumen['totalConSoporte'])) ?></td>
                        <td class="px-3 py-1.5"><?= $pctGlobal ?>%</td>
                    </tr>
                </tfoot>
            </table>
        </div>
    </div>

</body>

</html>