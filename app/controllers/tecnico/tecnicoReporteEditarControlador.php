<?php
if (!defined('ENTRADA_PRINCIPAL')) die("Acceso denegado.");

require_once __DIR__ . '/../../config/conexion.php';
require_once __DIR__ . '/../../models/tecnico/tecnicoReporteModelo.php';
require_once __DIR__ . '/../../models/orden/ordenCrearModelo.php';

class tecnicoReporteEditarControlador
{
    private $modelo;
    private $modeloMaestro;
    private $db;

    public function __construct()
    {
        $conexionObj = new Conexion();
        $this->db = $conexionObj->getConexion();
        $this->modelo = new tecnicoReporteModelo($this->db);
        $this->modeloMaestro = new ordenCrearModels($this->db);
    }

    /**
     * Normaliza la lista CSV de novedades recibida desde el formulario.
     * Descarta valores no numericos, menores o iguales a cero y duplicados.
     *
     * @param string|array $lista
     * @return array<int>
     */
    private function normalizarIdsNovedad($lista)
    {
        $items = is_array($lista) ? $lista : explode(',', (string)$lista);
        $ids = [];
        foreach ($items as $item) {
            $valor = trim((string)$item);
            if ($valor === '' || !is_numeric($valor)) continue;
            $id = (int)$valor;
            if ($id > 0) $ids[$id] = $id;
        }
        return array_values($ids);
    }

    public function index()
    {
        $idUsuarioLogueado = isset($_SESSION['usuario_id']) ? (int) $_SESSION['usuario_id'] : 0;
        $idOrden = isset($_GET['orden']) ? (int) $_GET['orden'] : 0;

        if ($idOrden === 0 || $idUsuarioLogueado === 0) {
            echo "<script>alert('Orden no válida.'); window.history.back();</script>";
            return;
        }

        $idTecnicoActual = $this->modelo->obtenerIdTecnicoPorUsuario($idUsuarioLogueado);
        
        // Obtenemos la orden directamente para edición sin importar si ya está finalizada
        $orden = $this->modelo->obtenerDetalleOrdenParaEdicion($idOrden);

        if (!$orden) {
            echo "<script>alert('La orden no existe en el sistema.'); window.history.back();</script>";
            return;
        }

        // La orden debe pertenecer al tecnico que esta en sesion.
        // Sin esta validacion un tecnico podria abrir (y luego guardar) el reporte
        // de una orden ajena, incluyendo sus novedades.
        if ($idTecnicoActual === 0 || (int)$orden['id_tecnico'] !== (int)$idTecnicoActual) {
            echo "<script>alert('La orden no pertenece a tu asignación.'); window.history.back();</script>";
            return;
        }

        // 🔥 PRECARGA DE DATOS EXISTENTES
        $reporteGuardado = $this->modelo->obtenerReporteGuardado($idOrden);
        if (!$reporteGuardado) {
            echo "<script>alert('Esta orden aún no tiene un reporte guardado para editar.'); window.history.back();</script>";
            return;
        }

        $repuestosGuardados = $this->modelo->obtenerRepuestosGuardados($idOrden);

        // Listas para selects
        $remisiones = $this->modelo->obtenerRemisionesTecnico($idTecnicoActual > 0 ? $idTecnicoActual : $orden['id_tecnico']);
        $estados = $this->modeloMaestro->obtenerEstadosMaquina();
        $calificaciones = $this->modeloMaestro->obtenerCalificaciones();
        $modalidades = $this->modelo->obtenerModalidades();
        $tiposManto = $this->modelo->obtenerTiposMantenimientoTecnico();
        $inventario = $this->modelo->obtenerTodosLosRepuestos();

        $titulo = "Editar Reporte de Servicio";
        $vistaContenido = "app/views/tecnico/tecnicoReporteEditarVista.php";
        include "app/views/plantillaVista.php";
    }

    public function actualizar()
    {
        while (ob_get_level()) ob_end_clean();
        header('Content-Type: application/json');

        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            echo json_encode(['success' => false, 'msj' => 'Método no permitido.']);
            exit;
        }

        $idUsuarioLogueado = isset($_SESSION['usuario_id']) ? (int) $_SESSION['usuario_id'] : 0;
        $idTecnicoActual = $this->modelo->obtenerIdTecnicoPorUsuario($idUsuarioLogueado);
        $idOrdenServicio = (int) ($_POST['id_ordenes_servicio'] ?? 0);

        // Validar pertenencia de la orden ANTES de escribir nada.
        // La orden ya esta finalizada (estado = 1) cuando se edita el reporte,
        // por eso se consulta sin filtro de estado y se valida id_tecnico.
        // Esto evita sobrescribir las novedades de ordenes ajenas.
        if ($idOrdenServicio === 0 || $idUsuarioLogueado === 0 || $idTecnicoActual === 0) {
            echo json_encode(['success' => false, 'msj' => 'Sesion expirada o ID de orden no valido.']);
            exit;
        }

        $ordenRealBD = $this->modelo->obtenerDetalleOrdenParaEdicion($idOrdenServicio);
        if (!$ordenRealBD || (int) $ordenRealBD['id_tecnico'] !== (int) $idTecnicoActual) {
            echo json_encode(['success' => false, 'msj' => 'La orden no existe o no te pertenece.']);
            exit;
        }

        // Dual-write novedad estado inicial: columna dedicada (limpia) + prefijo en actividades (visible en reportes)
        $novedadIni = trim($_POST['novedad_estado_inicial'] ?? '');
        if (mb_strlen($novedadIni) > 500) $novedadIni = mb_substr($novedadIni, 0, 500);
        $baseAct = preg_replace('/^\[ESTADO INICIAL:.*?\]\s*/is', '', trim($_POST['actividades_realizadas'] ?? ''));
        $actividadesFinal = $novedadIni !== '' ? '[ESTADO INICIAL: ' . $novedadIni . '] ' . $baseAct : $baseAct;

        // Persistir las novedades seleccionadas en el modal (orden_servicio_novedad).
        // 'novedades_gestionada' indica que el tecnico administro la lista en esta
        // sesion: si viene en '1' la lista se persiste tal cual (incluso vacia,
        // lo que elimina todas las novedades guardadas de la orden).
        // Si no viene gestionada, las novedades ya guardadas se conservan intactas.
        // Se hace ANTES de calcular 'tiene_novedad' para que el flag refleje
        // exactamente la lista final de novedades de la orden.
        $novSel = trim((string)($_POST['novedades_seleccionadas'] ?? ''));
        $gestionada = (isset($_POST['novedades_gestionada']) && $_POST['novedades_gestionada'] === '1');
        if ($gestionada || $novSel !== '') {
            $idsNov = $this->modelo->filtrarNovedadesValidas($this->normalizarIdsNovedad($novSel));
            $this->modelo->guardarNovedadesTecnico($idOrdenServicio, $idsNov);
        }

        // Armamos el array de datos principales (Idéntico a Crear, pero referenciando a Editar)
        $datos = [
            'id_ordenes_servicio'   => $idOrdenServicio,
            'id_tecnico'            => $idTecnicoActual,
            'numero_remision'       => $_POST['numero_remision'] ?? '',
            'hora_entrada'          => $_POST['hora_entrada'] ?? '',
            'hora_salida'           => $_POST['hora_salida'] ?? '',
            'tiempo_servicio'       => $_POST['tiempo_servicio'] ?? '',
            'actividades_realizadas'=> $actividadesFinal,
            'id_estado_maquina'     => $_POST['id_estado_maquina'] ?? null,
            'id_calificacion'       => !empty($_POST['id_calificacion']) ? $_POST['id_calificacion'] : null,
            'id_modalidad'          => !empty($_POST['id_modalidad']) ? (int)$_POST['id_modalidad'] : null,
            'id_tipo_mantenimiento' => $_POST['id_tipo_mantenimiento'] ?? null,
            'soporte_remoto'        => !empty($_POST['soporte_remoto']) ? $_POST['soporte_remoto'] : null,
            // La vista ya no muestra el checkbox; se conserva el valor previo via hidden (1/0)
            // Si ya hay novedades registradas en orden_servicio_novedad, esas mandan.
            'tiene_novedad'         => $this->modelo->resolverTieneNovedad($idOrdenServicio, $_POST['tiene_novedad'] ?? 0, $gestionada),
            'detalle_novedad'       => !empty($_POST['detalle_novedad']) ? $_POST['detalle_novedad'] : null,
            'repuestos_tecnico'     => !empty($_POST['json_repuestos']) ? $_POST['json_repuestos'] : null
        ];

        $datosComplementarios = [
            'id_orden_servicio'    => $idOrdenServicio,
            'numero_maquina'       => $_POST['numero_maquina'] ?? null,
            'serial_maquina'       => $_POST['serial_maquina'] ?? null,
            'serial_router'        => $_POST['serial_router'] ?? null,
            'serial_ups'           => $_POST['serial_ups'] ?? null,
            'pendientes'           => $_POST['pendientes'] ?? null,
            'administrador_punto'  => $_POST['administrador_punto'] ?? null,
            'celular_encargado'    => $_POST['celular_encargado'] ?? null,
            'id_estado_inicial'    => $_POST['id_estado_inicial'] ?? null,
            'novedad_estado_inicial' => $novedadIni !== '' ? $novedadIni : null
        ]; // NOTA: No pasamos GPS aquí.

        // Realizar los UPDATES
        $this->modelo->actualizarDatosComplementarios($datosComplementarios);
        $this->modelo->actualizarFechaModificacion($idOrdenServicio);

        if ($this->modelo->actualizarReporteTecnico($datos)) {

            // Actualizar SOLO el tipo de mantenimiento del punto (sin tocar la fecha de última visita)
            $ordenEdit = $this->modelo->obtenerDetalleOrdenParaEdicion($idOrdenServicio);
            if ($ordenEdit && !empty($ordenEdit['id_punto'])) {
                $this->modelo->actualizarTipoMantenimientoPunto(
                    $ordenEdit['id_punto'],
                    $datos['id_tipo_mantenimiento']
                );

                // Ciclo de contingencias (Opción A): misma regla que al crear el
                // reporte. Si la edición deja la máquina como OPERATIVA se
                // restaura; si queda FUERA DE SERVICIO permanece inactiva para
                // el ciclo de contingencias. El UPDATE solo afecta máquinas del
                // punto que estén marcadas con activo_operativo = 0.
                $restauracionMaquina = $this->modelo->restaurarMaquinasOperativasReporte(
                    $ordenEdit['id_punto'],
                    $datos['id_estado_maquina'] ?? null
                );
                if (empty($restauracionMaquina['status'])) {
                    error_log('[tecnicoReporteEditar] Restauración de máquina no aplicada: ' . ($restauracionMaquina['msg'] ?? 'sin detalle'));
                }
            }

            // Procesar nueva Firma Canvas (Solo si el técnico dibujó una nueva)
            if (!empty($_POST['firma_base64'])) {
                $remisionCarpeta = !empty($datos['numero_remision']) ? $datos['numero_remision'] : 'SIN_REMISION_' . $idOrdenServicio;
                $carpetaDestino = __DIR__ . '/../../uploads/imagenes_servicios/' . $remisionCarpeta . '/';
                if (!file_exists($carpetaDestino)) mkdir($carpetaDestino, 0777, true);

                $partesFirma = explode(',', $_POST['firma_base64']);
                if (count($partesFirma) === 2) {
                    $firmaDecodificada = base64_decode($partesFirma[1]);
                    $nombreFirma = 'REM-' . $remisionCarpeta . '_firma_EDIT_' . uniqid() . '.png';
                    
                    if (file_put_contents($carpetaDestino . $nombreFirma, $firmaDecodificada)) {
                        $rutaBDFirma = 'uploads/imagenes_servicios/' . $remisionCarpeta . '/' . $nombreFirma;
                        // Borrar firma anterior si existe y guardar nueva
                        $this->modelo->eliminarEvidenciaPorTipo($idOrdenServicio, 'firma');
                        $this->modelo->guardarEvidenciaFoto($idOrdenServicio, 'firma', $rutaBDFirma);
                    }
                }
            }

            // Procesar Repuestos modificados
            if (!empty($_POST['json_repuestos'])) {
                $repuestosUsados = json_decode($_POST['json_repuestos'], true);
                $this->modelo->limpiarRepuestosOrden($idOrdenServicio);
                if (is_array($repuestosUsados)) {
                    foreach ($repuestosUsados as $rep) {
                        $this->modelo->guardarRepuestoOrden($idOrdenServicio, (int)$rep['id'], (int)$rep['cantidad'], $rep['origen']);
                    }
                }
            }

            echo json_encode(['success' => true, 'msj' => 'Reporte editado y actualizado correctamente.']);
            exit;
        } else {
            echo json_encode(['success' => false, 'msj' => 'Error al actualizar la base de datos.']);
            exit;
        }
    }
}