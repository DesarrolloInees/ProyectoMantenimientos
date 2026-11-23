<?php
// app/controllers/reportes/reporteTiposDiaControlador.php
// Reportes nuevos:
//   1. Tipos de servicio por día: una tabla/gráfica POR CADA tipo de servicio,
//      con una fila por técnico y una columna por cada día del rango.
//   2. Validación conexión remota (soporte remoto): por técnico, cuántos servicios
//      del rango tienen diligenciado el campo soporte_remoto ("persona con la que
//      validaron conexión remota"; columna de la tabla ordenes_servicio).
if (!defined('ENTRADA_PRINCIPAL')) die("Acceso denegado.");

require_once __DIR__ . '/../../../vendor/autoload.php';
require_once __DIR__ . '/../../config/conexion.php';
require_once __DIR__ . '/../../models/reportes/reporteTecnicoModelo.php';
require_once __DIR__ . '/../../helpers/resumenTiposServicio.php';

use Spatie\Browsershot\Browsershot;

class reporteTiposDiaControlador
{
    private $modelo;
    private $db;

    /** Categorías del helper ResumenTiposServicio (mismos colores de las tarjetas del R. Técnico). */
    public $categorias = [
        'basico'             => ['titulo' => 'Preventivo Básico',   'color' => '#0ea5e9'],
        'profundo'           => ['titulo' => 'Preventivo Profundo', 'color' => '#6366f1'],
        'correctivo'         => ['titulo' => 'Correctivo',          'color' => '#f59e0b'],
        'fallido'            => ['titulo' => 'Fallido',             'color' => '#ef4444'],
        'nueva_arquitectura' => ['titulo' => 'Nueva Arquitectura',  'color' => '#14b8a6'],
        'otros'              => ['titulo' => 'Otros',               'color' => '#6b7280'],
    ];

    public function __construct()
    {
        $conexionObj = new Conexion();
        $this->db = $conexionObj->getConexion();
        $this->modelo = new ReporteTecnicoModelo($this->db);

        if (session_status() === PHP_SESSION_NONE) {
            session_start();
        }
    }

    /* ============================================================
     * VISTA WEB
     * ============================================================ */
    public function index()
    {
        $filtros = [
            'id_tecnico'   => '',
            'fecha_inicio' => date('Y-m-01'),
            'fecha_fin'    => date('Y-m-d'),
        ];
        $mensaje = '';
        $datos = [];
        $dias = [];
        $resumen = $this->resumenVacio();
        $nombreTecnicoFiltro = '';

        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $filtros['id_tecnico']   = $_POST['id_tecnico'] ?? '';
            $filtros['fecha_inicio'] = $_POST['fecha_inicio'] ?? '';
            $filtros['fecha_fin']    = $_POST['fecha_fin'] ?? '';

            if (!empty($filtros['fecha_inicio']) && !empty($filtros['fecha_fin'])) {
                if (strtotime($filtros['fecha_fin']) < strtotime($filtros['fecha_inicio'])) {
                    $tmp = $filtros['fecha_inicio'];
                    $filtros['fecha_inicio'] = $filtros['fecha_fin'];
                    $filtros['fecha_fin'] = $tmp;
                }

                $datos = $this->modelo->generarReporteServicios(
                    $filtros['id_tecnico'],
                    $filtros['fecha_inicio'],
                    $filtros['fecha_fin']
                );
                $dias = $this->diasDelRango($filtros['fecha_inicio'], $filtros['fecha_fin']);
                $resumen = $this->construirResumen($datos, $dias);

                if (empty($datos)) {
                    $mensaje = "No se encontraron servicios en ese rango de fechas.";
                }

                if (!empty($filtros['id_tecnico'])) {
                    foreach ($this->modelo->obtenerTecnicos() as $t) {
                        if ((string)$t['id_tecnico'] === (string)$filtros['id_tecnico']) {
                            $nombreTecnicoFiltro = $t['nombre_tecnico'];
                            break;
                        }
                    }
                }
            } else {
                $mensaje = "Por favor selecciona el rango de fechas.";
            }
        }

        $listaTecnicos = $this->modelo->obtenerTecnicos();
        $categorias = $this->categorias;

        $titulo = "Tipos de Servicio por Día";
        $vistaContenido = "app/views/reportes/reporteTiposDiaVista.php";
        include "app/views/plantillaVista.php";
    }

    /* ============================================================
     * PDF (mismo patrón Browsershot del Reporte Técnico)
     * ============================================================ */
    public function generarPDF()
    {
        $fechaInicio = $_GET['fecha_inicio'] ?? date('Y-m-01');
        $fechaFin    = $_GET['fecha_fin'] ?? date('Y-m-d');
        $id_tecnico  = $_GET['id_tecnico'] ?? '';

        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $fechaInicio)) {
            $fechaInicio = date('Y-m-01');
        }
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $fechaFin)) {
            $fechaFin = date('Y-m-d');
        }
        if (strtotime($fechaFin) < strtotime($fechaInicio)) {
            $tmp = $fechaInicio;
            $fechaInicio = $fechaFin;
            $fechaFin = $tmp;
        }

        $datos   = $this->modelo->generarReporteServicios($id_tecnico, $fechaInicio, $fechaFin);
        $dias    = $this->diasDelRango($fechaInicio, $fechaFin);
        $resumen = $this->construirResumen($datos, $dias);
        $categorias = $this->categorias;

        $nombreTecnicoFiltro = '';
        if (!empty($id_tecnico)) {
            foreach ($this->modelo->obtenerTecnicos() as $t) {
                if ((string)$t['id_tecnico'] === (string)$id_tecnico) {
                    $nombreTecnicoFiltro = $t['nombre_tecnico'];
                    break;
                }
            }
        }

        // Logo en base64 (compartido con el PDF del reporte técnico)
        $rutaLogo = __DIR__ . '/../../logos/logoIneesSinFondo.png';
        if (!file_exists($rutaLogo)) {
            $rutaLogo = __DIR__ . '/../../logos/logoInees.jpg';
        }
        $logoBase64 = '';
        if (file_exists($rutaLogo)) {
            $type = strtolower(pathinfo($rutaLogo, PATHINFO_EXTENSION));
            $type = ($type === 'jpg') ? 'jpeg' : $type;
            $logoBase64 = 'data:image/' . $type . ';base64,' . base64_encode(file_get_contents($rutaLogo));
        }

        $fechaIso    = $fechaInicio;
        $fechaFinIso = $fechaFin;

        if (ob_get_length()) {
            ob_end_clean();
        }
        ob_start();
        include __DIR__ . '/../../views/reportes/reporteTiposDiaGenerar.php';
        $html = ob_get_clean();

        $this->enviarPdf(
            $html,
            date('d/m/Y', strtotime($fechaInicio)) . ' al ' . date('d/m/Y', strtotime($fechaFin)),
            $fechaInicio,
            $fechaFin
        );
    }

    /* ============================================================
     * DATOS
     * ============================================================ */

    /** Estructura base del resumen (evita warnings cuando no hay datos). */
    private function resumenVacio()
    {
        $r = [
            'matriz'            => [], // [categoria][tecnico][fecha] => cantidad
            'totalesDia'        => [], // [categoria][fecha] => cantidad
            'totalPorTecnico'   => [], // [categoria][tecnico] => cantidad
            'totalPorCategoria' => [], // [categoria] => cantidad
            'tecnicos'          => [], // [categoria] => [nombres con datos]
            'soporte'           => [], // [tecnico] => ['total'=>n,'con'=>n]
            'totalDiaTecnico'   => [], // [tecnico][fecha] => total servicios (todos los tipos)
            'totalDiaGeneral'   => [], // [fecha] => total servicios (todos los tecnicos)
            'tecnicosOrdenados' => [],
            'totalServicios'    => 0,
            'totalConSoporte'   => 0,
        ];
        foreach ($this->categorias as $cat => $cfg) {
            $r['matriz'][$cat] = [];
            $r['totalesDia'][$cat] = [];
            $r['totalPorTecnico'][$cat] = [];
            $r['totalPorCategoria'][$cat] = 0;
            $r['tecnicos'][$cat] = [];
        }
        return $r;
    }

    /** Construye las matrices del reporte a partir del listado de servicios. */
    private function construirResumen($datos, $dias)
    {
        $r = $this->resumenVacio();

        // Pre-inicializar totales por día para que los días sin servicios queden en 0.
        foreach ($this->categorias as $cat => $cfg) {
            foreach ($dias as $d) {
                $r['totalesDia'][$cat][$d['fecha']] = 0;
            }
        }
        foreach ($dias as $d) {
            $r['totalDiaGeneral'][$d['fecha']] = 0;
        }

        foreach ($datos as $item) {
            $tec   = !empty($item['nombre_tecnico']) ? trim($item['nombre_tecnico']) : 'Sin Nombre';
            $fecha = !empty($item['fecha_visita']) ? substr((string)$item['fecha_visita'], 0, 10) : '';
            $cat   = ResumenTiposServicio::clasificar($item['tipo_mantenimiento'] ?? '');
            if (!isset($this->categorias[$cat])) {
                $cat = 'otros';
            }

            // 1. Matriz por tipo / técnico / día
            if (!isset($r['matriz'][$cat][$tec])) {
                $r['matriz'][$cat][$tec] = [];
                $r['totalPorTecnico'][$cat][$tec] = 0;
                $r['tecnicos'][$cat][] = $tec;
            }
            $r['matriz'][$cat][$tec][$fecha] = ($r['matriz'][$cat][$tec][$fecha] ?? 0) + 1;
            $r['totalPorTecnico'][$cat][$tec]++;
            $r['totalesDia'][$cat][$fecha] = ($r['totalesDia'][$cat][$fecha] ?? 0) + 1;
            $r['totalPorCategoria'][$cat]++;

            // Denominadores de los porcentajes por día
            $r['totalDiaTecnico'][$tec][$fecha] = ($r['totalDiaTecnico'][$tec][$fecha] ?? 0) + 1;
            $r['totalDiaGeneral'][$fecha] = ($r['totalDiaGeneral'][$fecha] ?? 0) + 1;

            // 2. Soporte remoto (validación de conexión remota)
            if (!isset($r['soporte'][$tec])) {
                $r['soporte'][$tec] = ['total' => 0, 'con' => 0];
            }
            $r['soporte'][$tec]['total']++;
            if (trim((string)($item['soporte_remoto'] ?? '')) !== '') {
                $r['soporte'][$tec]['con']++;
                $r['totalConSoporte']++;
            }

            $r['totalServicios']++;
        }

        $r['tecnicosOrdenados'] = $this->ordenarTecnicos(array_keys($r['soporte']));

        return $r;
    }

    /** Listado de días (fecha + número del día del mes) para las columnas. */
    public function diasDelRango($inicio, $fin)
    {
        $dias = [];
        $cursor = strtotime($inicio . ' 00:00:00');
        $finTs  = strtotime($fin . ' 00:00:00');
        if ($cursor === false || $finTs === false) {
            return $dias;
        }

        $guard = 0;
        while ($cursor <= $finTs && $guard < 370) {
            $dias[] = [
                'fecha' => date('Y-m-d', $cursor),
                'dia'   => (int)date('j', $cursor),
            ];
            $cursor = strtotime('+1 day', $cursor);
            $guard++;
        }
        return $dias;
    }

    /**
     * Orden personalizado de técnicos (idéntico al usado en el Reporte Técnico / Excel).
     */
    private function ordenarTecnicos($nombres)
    {
        $ordenPersonalizado = [
            "MURGAS", "JHONY", "MAICOL", "RUIZ", "ORJUELA", "FORERO",
            "ESPINOSA", "MAURICIO", "JHONATAN", "ORTIZ", "CERVERA",
            "VILORIA", "SAAVEDRA", "BENAVIDES"
        ];

        $indice = function ($nombre) use ($ordenPersonalizado) {
            $norm = strtr($nombre . 'NFD', "\u{0300}-\u{036F}", '');
            $norm = mb_strtoupper($norm, 'UTF-8');
            foreach ($ordenPersonalizado as $i => $clave) {
                if (strpos($norm, mb_strtoupper($clave, 'UTF-8')) !== false) {
                    return $i;
                }
            }
            return 999;
        };

        usort($nombres, function ($a, $b) use ($indice) {
            $ia = $indice($a);
            $ib = $indice($b);
            if ($ia === $ib) {
                return strcmp($a, $b);
            }
            return ($ia < $ib) ? -1 : 1;
        });

        return $nombres;
    }

    /**
     * Convierte el HTML en PDF usando Chromium (Node + Browsershot).
     * Mismo patrón del Reporte Técnico.
     */
    private function enviarPdf($html, $etiquetaPeriodo, $fechaIso, $fechaFin = null)
    {
        $footerHtml = '
        <div style="width: 100%; font-size: 9px; padding-left: 10px; padding-right: 10px; padding-bottom: 5px; font-family: sans-serif; color: #64748b; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center;">
            <div style="width: 33%; text-transform: uppercase; letter-spacing: 2px; font-weight: bold; color: #94a3b8;">
                Documento Confidencial
            </div>
            <div style="width: 33%; text-align: center; font-weight: bold;">'
            . $etiquetaPeriodo . '</div>
            <div style="width: 33%; text-align: right;">
                <span style="background-color: #f8fafc; border: 1px solid #cbd5e1; padding: 2px 8px; border-radius: 4px; font-weight: bold; color: #475569;">
                    Página <span class="pageNumber"></span>
                </span>
            </div>
        </div>';

        try {
            $nodePath = 'C:\Program Files\nodejs\node.exe';
            $npmPath = 'C:\Program Files\nodejs\npm.cmd';

            $posiblesRutasChrome = [
                'C:\Users\User\.cache\puppeteer\chrome\win64-144.0.7559.96\chrome-win64\chrome.exe',
                'C:\Program Files\Google\Chrome\Application\chrome.exe',
                'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe'
            ];
            $chromePath = null;
            foreach ($posiblesRutasChrome as $ruta) {
                if (file_exists($ruta)) {
                    $chromePath = $ruta;
                    break;
                }
            }

            $browsershot = Browsershot::html($html)
                ->setNodeBinary($nodePath)
                ->setNpmBinary($npmPath)
                ->setOption('args', ['--no-sandbox'])
                ->format('A4')
                ->landscape()
                ->margins(10, 10, 15, 10)
                ->scale(0.8)
                ->timeout(120)
                ->showBrowserHeaderAndFooter()
                ->headerHtml('<div></div>')
                ->footerHtml($footerHtml);

            if ($chromePath) {
                $browsershot->setChromePath($chromePath);
            }

            $pdfContent = $browsershot->pdf();

            $nombreArchivo = "Reporte_Tipos_Por_Dia_"
                . date('d-m-Y', strtotime($fechaIso)) . "_al_" . date('d-m-Y', strtotime($fechaFin ?? $fechaIso)) . ".pdf";

            header('Content-Type: application/pdf');
            header('Content-Disposition: inline; filename="' . $nombreArchivo . '"');
            header('Content-Length: ' . strlen($pdfContent));
            echo $pdfContent;
            exit;
        } catch (Exception $e) {
            echo "<h1>Error generando PDF de Tipos por Día</h1><p>" . $e->getMessage() . "</p>";
            exit;
        }
    }
}
