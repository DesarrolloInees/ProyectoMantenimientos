<?php
if (!defined('ENTRADA_PRINCIPAL'))
    die("Acceso denegado.");

class tecnicoReporteModelo
{
    private $conn;

    public function __construct($db)
    {
        $this->conn = $db;
    }

    // --- NUEVA FUNCIÓN: Traduce el usuario_id de la sesión al id_tecnico ---
    public function obtenerIdTecnicoPorUsuario($idUsuario)
    {
        try {
            $sql = "SELECT id_tecnico FROM tecnico WHERE usuario_id = :id_usuario LIMIT 1";
            $stmt = $this->conn->prepare($sql);
            $stmt->execute([':id_usuario' => $idUsuario]);
            $res = $stmt->fetch(PDO::FETCH_ASSOC);
            return $res ? (int) $res['id_tecnico'] : 0;
        } catch (PDOException $e) {
            return 0;
        }
    }
    public function obtenerModalidades()
    {
        $sql = "SELECT id_modalidad, nombre_modalidad FROM modalidad_operativa ORDER BY id_modalidad ASC";
        $stmt = $this->conn->prepare($sql);
        $stmt->execute();
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }


    // Traer todos los detalles de la orden para mostrarlos al técnico
    public function obtenerDetalleOrden($idOrden, $idTecnico)
    {
        try {
            $sql = "SELECT 
                    os.id_ordenes_servicio,
                    os.id_cliente,                    
                    os.id_punto,                     
                    os.fecha_visita,
                    os.hora_entrada,
                    os.hora_salida,
                    os.id_tipo_mantenimiento,
                    COALESCE(os.id_modalidad, p.id_modalidad, 1) AS id_modalidad,
                    c.nombre_cliente,
                    p.nombre_punto,
                    p.direccion,
                    m.device_id,
                    tm.nombre_tipo_maquina,
                    tmt.nombre_completo AS tipo_mantenimiento,
                    os.id_estado_maquina,
                    os.actividades_realizadas
                FROM ordenes_servicio os
                LEFT JOIN cliente c ON os.id_cliente = c.id_cliente
                LEFT JOIN punto p ON os.id_punto = p.id_punto
                LEFT JOIN maquina m ON os.id_maquina = m.id_maquina
                LEFT JOIN tipo_maquina tm ON m.id_tipo_maquina = tm.id_tipo_maquina
                LEFT JOIN tipo_mantenimiento tmt ON os.id_tipo_mantenimiento = tmt.id_tipo_mantenimiento
                WHERE os.id_ordenes_servicio = :id_orden 
                AND os.id_tecnico = :id_tecnico 
                AND os.estado = 2 LIMIT 1";

            $stmt = $this->conn->prepare($sql);
            $stmt->execute([
                ':id_orden' => $idOrden,
                ':id_tecnico' => $idTecnico
            ]);
            return $stmt->fetch(PDO::FETCH_ASSOC);
        } catch (PDOException $e) {
            error_log("Error obtenerDetalleOrden: " . $e->getMessage());
            return false;
        }
    }

    // Traer las remisiones físicas disponibles del técnico
    public function obtenerRemisionesTecnico($idTecnico)
    {
        try {
            $sql = "SELECT numero_remision 
                    FROM control_remisiones 
                    WHERE id_tecnico = :id_tecnico 
                    AND id_estado = (SELECT id_estado FROM estados_remision WHERE nombre_estado = 'DISPONIBLE' LIMIT 1)
                    ORDER BY CAST(numero_remision AS UNSIGNED) ASC";
            $stmt = $this->conn->prepare($sql);
            $stmt->execute([':id_tecnico' => $idTecnico]);
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (PDOException $e) {
            return [];
        }
    }


    // --- NUEVA FUNCIÓN: Traer Tipos de Mantenimiento (Ocultando Garantía - ID 5) ---
    public function obtenerTiposMantenimientoTecnico()
    {
        try {
            $sql = "SELECT id_tipo_mantenimiento, nombre_completo 
                    FROM tipo_mantenimiento 
                    WHERE estado = 1 AND id_tipo_mantenimiento != 5";
            $stmt = $this->conn->prepare($sql);
            $stmt->execute();
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (PDOException $e) {
            return [];
        }
    }


    // --- NUEVA FUNCIÓN: Obtener SOLO el inventario de este técnico ---
    public function obtenerInventarioTecnico($idTecnico)
    {
        try {
            $sql = "SELECT i.id_repuesto, r.nombre_repuesto, i.cantidad_actual 
                    FROM inventario_tecnico i
                    INNER JOIN repuesto r ON i.id_repuesto = r.id_repuesto
                    WHERE i.id_tecnico = :id_tec AND i.estado = 1 AND i.cantidad_actual > 0
                    ORDER BY r.nombre_repuesto ASC";
            $stmt = $this->conn->prepare($sql);
            $stmt->execute([':id_tec' => $idTecnico]);
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (PDOException $e) {
            return [];
        }
    }

    /**
     * Obtiene la delegación de un punto
     */
    public function obtenerIdDelegacionPunto($idPunto)
    {
        try {
            $sql = "SELECT id_delegacion FROM punto WHERE id_punto = :id LIMIT 1";
            $stmt = $this->conn->prepare($sql);
            $stmt->execute([':id' => $idPunto]);
            $res = $stmt->fetch(PDO::FETCH_ASSOC);
            return $res ? (int) $res['id_delegacion'] : 0;
        } catch (PDOException $e) {
            return 0;
        }
    }

    /**
     * Obtiene valor de un parámetro
     */
    private function obtenerValorParametro($clave)
    {
        try {
            $sql = "SELECT valor FROM parametros WHERE clave = :clave LIMIT 1";
            $stmt = $this->conn->prepare($sql);
            $stmt->execute([':clave' => $clave]);
            $res = $stmt->fetch(PDO::FETCH_ASSOC);
            return $res ? floatval($res['valor']) : 0;
        } catch (PDOException $e) {
            return 0;
        }
    }

    public function tecnicoYaCobroViaticosHoy($idTecnico, $fecha, $idOrdenActual = null)
    {
        $sql = "SELECT COUNT(*) as total 
            FROM ordenes_servicio 
            WHERE id_tecnico = :id_tec 
                AND fecha_visita = :fecha 
                AND valor_viaticos > 0";
        if ($idOrdenActual) {
            $sql .= " AND id_ordenes_servicio != :id_orden";
        }
        $stmt = $this->conn->prepare($sql);
        $params = [':id_tec' => $idTecnico, ':fecha' => $fecha];
        if ($idOrdenActual) {
            $params[':id_orden'] = $idOrdenActual;
        }
        $stmt->execute($params);
        return $stmt->fetchColumn() > 0;
    }

    public function guardarEvidenciaFoto($idOrden, $tipoEvidencia, $rutaArchivo)
    {
        try {
            $sql = "INSERT INTO evidencia_servicio (id_orden_servicio, tipo_evidencia, ruta_archivo) 
                    VALUES (:id_orden, :tipo, :ruta)";
            $stmt = $this->conn->prepare($sql);
            return $stmt->execute([
                ':id_orden' => $idOrden,
                ':tipo' => $tipoEvidencia,
                ':ruta' => $rutaArchivo
            ]);
        } catch (PDOException $e) {
            error_log("Error guardando foto: " . $e->getMessage());
            return false;
        }
    }

    public function obtenerEvidenciasPorOrden($idOrden)
    {
        try {
            $sql = "SELECT id_evidencia, tipo_evidencia, ruta_archivo 
                    FROM evidencia_servicio 
                    WHERE id_orden_servicio = :id_orden";
            $stmt = $this->conn->prepare($sql);
            $stmt->execute([':id_orden' => $idOrden]);
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (PDOException $e) {
            error_log("Error obteniendo evidencias: " . $e->getMessage());
            return [];
        }
    }

    public function eliminarEvidencia($idEvidencia)
    {
        try {
            $sqlSelect = "SELECT ruta_archivo FROM evidencia_servicio WHERE id_evidencia = :id";
            $stmtSelect = $this->conn->prepare($sqlSelect);
            $stmtSelect->execute([':id' => $idEvidencia]);
            $foto = $stmtSelect->fetch(PDO::FETCH_ASSOC);

            if ($foto) {
                $sqlDelete = "DELETE FROM evidencia_servicio WHERE id_evidencia = :id";
                $stmtDelete = $this->conn->prepare($sqlDelete);
                $stmtDelete->execute([':id' => $idEvidencia]);

                return ['success' => true, 'ruta' => $foto['ruta_archivo']];
            }
            return ['success' => false, 'msj' => 'No se encontró la foto en la BD con ese ID.'];
        } catch (PDOException $e) {
            return ['success' => false, 'msj' => 'Error SQL al borrar: ' . $e->getMessage()];
        }
    }

    public function eliminarTodasEvidenciasOrden($idOrden)
    {
        try {
            $sql = "DELETE FROM evidencia_servicio WHERE id_orden_servicio = :id_orden";
            $stmt = $this->conn->prepare($sql);
            $stmt->execute([':id_orden' => $idOrden]);
            return ['success' => true];
        } catch (PDOException $e) {
            return ['success' => false, 'msj' => 'Error SQL al vaciar: ' . $e->getMessage()];
        }
    }


    public function limpiarRepuestosOrden($idOrden)
    {
        try {
            $sql = "DELETE FROM orden_servicio_repuesto WHERE id_orden_servicio = :id_orden";
            $stmt = $this->conn->prepare($sql);
            return $stmt->execute([':id_orden' => $idOrden]);
        } catch (PDOException $e) {
            error_log("Error limpiando repuestos: " . $e->getMessage());
            return false;
        }
    }

    public function guardarRepuestoOrden($idOrden, $idRepuesto, $cantidad, $origen)
    {
        try {
            $sql = "INSERT INTO orden_servicio_repuesto (id_orden_servicio, id_repuesto, origen, cantidad, valor_unitario) 
                    SELECT :id_orden, :id_repuesto, :origen, :cantidad, valor_venta
                    FROM repuesto
                    WHERE id_repuesto = :id_repuesto";

            $stmt = $this->conn->prepare($sql);
            return $stmt->execute([
                ':id_orden' => $idOrden,
                ':id_repuesto' => $idRepuesto,
                ':cantidad' => $cantidad,
                ':origen' => $origen
            ]);
        } catch (PDOException $e) {
            error_log("Error guardando repuesto: " . $e->getMessage());
            return false;
        }
    }



    public function guardarReporteTecnico($datos)
    {
        try {
            $sqlInfo = "SELECT os.fecha_visita, os.id_punto, os.id_modalidad AS orden_modalidad, p.id_modalidad AS punto_modalidad, m.id_tipo_maquina
                    FROM ordenes_servicio os
                    LEFT JOIN punto p ON os.id_punto = p.id_punto
                    LEFT JOIN maquina m ON os.id_maquina = m.id_maquina
                    WHERE os.id_ordenes_servicio = :id_orden";
            $stmtInfo = $this->conn->prepare($sqlInfo);
            $stmtInfo->execute([':id_orden' => $datos['id_ordenes_servicio']]);
            $infoOrden = $stmtInfo->fetch(PDO::FETCH_ASSOC);

            $valorServicio = 0;
            $esFueraDelegacion = 0;
            $diasViaticos = 0;
            $valorViaticos = 0;
            $idModalidad = !empty($datos['id_modalidad']) ? (int)$datos['id_modalidad'] : (!empty($infoOrden['orden_modalidad']) ? (int)$infoOrden['orden_modalidad'] : (!empty($infoOrden['punto_modalidad']) ? (int)$infoOrden['punto_modalidad'] : 1));

            if ($infoOrden) {
                $anio = date('Y', strtotime($infoOrden['fecha_visita']));
                $idTipoMaquina = $infoOrden['id_tipo_maquina'];
                $idTipoMantenimiento = $datos['id_tipo_mantenimiento'];

                $sqlTarifa = "SELECT precio FROM tarifa 
                            WHERE id_tipo_maquina = :tipo_maq
                                AND id_tipo_mantenimiento = :tipo_manto
                                AND id_modalidad = :modalidad
                                AND año_vigencia = :anio
                            LIMIT 1";
                $stmtTarifa = $this->conn->prepare($sqlTarifa);
                $stmtTarifa->execute([
                    ':tipo_maq' => $idTipoMaquina,
                    ':tipo_manto' => $idTipoMantenimiento,
                    ':modalidad' => $idModalidad,
                    ':anio' => $anio
                ]);
                $resTarifa = $stmtTarifa->fetch(PDO::FETCH_ASSOC);
                if ($resTarifa && $resTarifa['precio'] !== false) {
                    $valorServicio = floatval($resTarifa['precio']);
                }

                $delegacionesPrincipales = [1, 2, 3, 4, 5];
                $idDelegacionPunto = $this->obtenerIdDelegacionPunto($infoOrden['id_punto']);

                if ($idModalidad === 2 && $idDelegacionPunto > 0 && !in_array($idDelegacionPunto, $delegacionesPrincipales)) {
                    $esFueraDelegacion = 1;

                    $yaCobroHoy = $this->tecnicoYaCobroViaticosHoy(
                        $datos['id_tecnico'],
                        $infoOrden['fecha_visita'],
                        $datos['id_ordenes_servicio']
                    );

                    if (!$yaCobroHoy) {
                        $diasViaticos = 1;
                        $tarifaViatico = $this->obtenerValorParametro('Recargo_Servicios_Interurbanos');
                        $valorViaticos = $diasViaticos * $tarifaViatico;
                    }
                }
            }

            $sql = "UPDATE ordenes_servicio SET 
                    id_cliente = :id_cliente,              
                    id_punto = :id_punto,
                    id_modalidad = :id_modalidad,
                    numero_remision = :remision,
                    id_tipo_mantenimiento = :id_tipo_manto,
                    valor_servicio = :valor_servicio,
                    es_fuera_delegacion = :es_fuera,
                    dias_viaticos = :dias_viaticos,
                    valor_viaticos = :valor_viaticos,
                    hora_entrada = :entrada,
                    hora_salida = :salida,
                    tiempo_servicio = :tiempo,
                    actividades_realizadas = :actividades,
                    id_estado_maquina = :id_estado,
                    id_calificacion = :id_calif,
                    tiene_novedad = :tiene_novedad,
                    detalle_novedad = :detalle_novedad,
                    soporte_remoto = :soporte_remoto,
                    repuestos_tecnico = :repuestos_tecnico,
                    estado = 1
                WHERE id_ordenes_servicio = :id_orden 
                AND id_tecnico = :id_tecnico";

            $stmt = $this->conn->prepare($sql);
            return $stmt->execute([
                ':id_cliente' => $datos['id_cliente'] ?? null,
                ':id_punto' => $datos['id_punto'] ?? null,
                ':id_modalidad' => $idModalidad,
                ':remision' => $datos['numero_remision'],
                ':id_tipo_manto' => $datos['id_tipo_mantenimiento'],
                ':valor_servicio' => $valorServicio,
                ':es_fuera' => $esFueraDelegacion,
                ':dias_viaticos' => $diasViaticos,
                ':valor_viaticos' => $valorViaticos,
                ':entrada' => $datos['hora_entrada'],
                ':salida' => $datos['hora_salida'],
                ':tiempo' => $datos['tiempo_servicio'] ?? '00:00', // 🔥 VALOR POR DEFECTO
                ':actividades' => $datos['actividades_realizadas'],
                ':id_estado' => $datos['id_estado_maquina'],
                ':id_calif' => $datos['id_calificacion'],
                ':tiene_novedad' => $datos['tiene_novedad'],
                ':detalle_novedad' => $datos['detalle_novedad'],
                ':soporte_remoto' => $datos['soporte_remoto'],
                ':repuestos_tecnico' => $datos['repuestos_tecnico'],
                ':id_orden' => $datos['id_ordenes_servicio'],
                ':id_tecnico' => $datos['id_tecnico']
            ]);

            // PENDIENTE DE IMPLEMENTACIÓN — Monitoreo live desactivado temporalmente
            // Se comentó porque la tabla monitoreo_motorizados_live aún no está lista
            // para recibir registros en este flujo. Revisar cuando se retome el módulo.
            /*
            if ($resultado) {
                try {
                    $sqlLive = "UPDATE monitoreo_motorizados_live 
                        SET estado_actual = 'Finalizado', 
                            hora_fin = NOW(), 
                            duracion_real_minutos = TIMESTAMPDIFF(MINUTE, hora_inicio, NOW()),
                            id_tipo_mantenimiento = :tipo_final
                        WHERE id_tecnico = :id_tecnico 
                        AND (id_punto = :id_punto OR :id_punto_null IS NULL)
                        AND estado_actual = 'En Progreso'
                        ORDER BY id_monitoreo DESC LIMIT 1";
        $stmtLive = $this->conn->prepare($sqlLive);
        $puntoId = !empty($datos['id_punto']) ? $datos['id_punto'] : null;
        $stmtLive->execute([
            ':tipo_final' => $datos['id_tipo_mantenimiento'],
            ':id_tecnico' => $datos['id_tecnico'],
            ':id_punto' => $puntoId,
            ':id_punto_null' => $puntoId
        ]);
    } catch (Exception $eLive) {
        error_log("Error finalizando monitoreo live en reporte: " . $eLive->getMessage());
    }
}
*/

            return $resultado;
        } catch (PDOException $e) {
            error_log("Error guardarReporteTecnico: " . $e->getMessage());
            return false;
        }
    }

    public function guardarDatosComplementarios($datosComp)
    {
        // Normalizar: si la columna nueva no existe en algún ambiente, caemos al SQL viejo
        if (!array_key_exists('novedad_estado_inicial', $datosComp)) {
            $datosComp['novedad_estado_inicial'] = null;
        }
        try {
            if (!$this->columnaExiste('ordenes_servicio_complemento', 'novedad_estado_inicial')) {
                return $this->guardarDatosComplementariosLegacy($datosComp);
            }
            $sql = "INSERT INTO ordenes_servicio_complemento (
                        id_orden_servicio, numero_maquina, serial_maquina, serial_router, 
                        serial_ups, pendientes, administrador_punto, celular_encargado, id_estado_inicial, novedad_estado_inicial,
                        latitud_fin, longitud_fin, estado
                    ) VALUES (
                        :id_orden, :num_maq, :ser_maq, :ser_rout, 
                        :ser_ups, :pendientes, :admin, :celular, :est_ini, :nov_ini,
                        :lat_fin, :lon_fin, 1
                    ) ON DUPLICATE KEY UPDATE 
                        numero_maquina = VALUES(numero_maquina),
                        serial_maquina = VALUES(serial_maquina),
                        serial_router = VALUES(serial_router),
                        serial_ups = VALUES(serial_ups),
                        pendientes = VALUES(pendientes),
                        administrador_punto = VALUES(administrador_punto),
                        celular_encargado = VALUES(celular_encargado),
                        id_estado_inicial = VALUES(id_estado_inicial),
                        novedad_estado_inicial = VALUES(novedad_estado_inicial),
                        latitud_fin = VALUES(latitud_fin),
                        longitud_fin = VALUES(longitud_fin)";

            $stmt = $this->conn->prepare($sql);

            $resultado = $stmt->execute([
                ':id_orden' => $datosComp['id_orden_servicio'],
                ':num_maq' => $datosComp['numero_maquina'],
                ':ser_maq' => $datosComp['serial_maquina'],
                ':ser_rout' => $datosComp['serial_router'],
                ':ser_ups' => $datosComp['serial_ups'],
                ':pendientes' => $datosComp['pendientes'],
                ':admin' => $datosComp['administrador_punto'],
                ':celular' => $datosComp['celular_encargado'],
                ':est_ini' => $datosComp['id_estado_inicial'],
                ':nov_ini' => $datosComp['novedad_estado_inicial'],
                ':lat_fin' => $datosComp['latitud_fin'],
                ':lon_fin' => $datosComp['longitud_fin']
            ]);

            if (!$resultado) {
                error_log("Fallo SQL Complemento: " . print_r($stmt->errorInfo(), true));
            }

            return $resultado;

        } catch (PDOException $e) {
            // Fallback: si la columna no existe en este ambiente, guardar con SQL viejo
            if (strpos($e->getMessage(), 'novedad_estado_inicial') !== false) {
                return $this->guardarDatosComplementariosLegacy($datosComp);
            }
            error_log("Error guardarDatosComplementarios Excepcion: " . $e->getMessage());
            return false;
        }
    }

    private function columnaExiste($tabla, $columna)
    {
        try {
            $sql = "SELECT COUNT(*) n FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :t AND COLUMN_NAME = :c";
            $st = $this->conn->prepare($sql);
            $st->execute([':t' => $tabla, ':c' => $columna]);
            $r = $st->fetch(PDO::FETCH_ASSOC);
            return $r && (int)($r['n'] ?? 0) > 0;
        } catch (PDOException $e) {
            return true; // si no podemos verificar, intentar SQL nuevo y dejar que el catch haga fallback
        }
    }

    private function guardarDatosComplementariosLegacy($datosComp)
    {
        $sql = "INSERT INTO ordenes_servicio_complemento (
                        id_orden_servicio, numero_maquina, serial_maquina, serial_router, 
                        serial_ups, pendientes, administrador_punto, celular_encargado, id_estado_inicial, 
                        latitud_fin, longitud_fin, estado
                    ) VALUES (
                        :id_orden, :num_maq, :ser_maq, :ser_rout, 
                        :ser_ups, :pendientes, :admin, :celular, :est_ini, 
                        :lat_fin, :lon_fin, 1
                    ) ON DUPLICATE KEY UPDATE 
                        numero_maquina = VALUES(numero_maquina),
                        serial_maquina = VALUES(serial_maquina),
                        serial_router = VALUES(serial_router),
                        serial_ups = VALUES(serial_ups),
                        pendientes = VALUES(pendientes),
                        administrador_punto = VALUES(administrador_punto),
                        celular_encargado = VALUES(celular_encargado),
                        id_estado_inicial = VALUES(id_estado_inicial),
                        latitud_fin = VALUES(latitud_fin),
                        longitud_fin = VALUES(longitud_fin)";
        $stmt = $this->conn->prepare($sql);
        return $stmt->execute([
            ':id_orden' => $datosComp['id_orden_servicio'],
            ':num_maq' => $datosComp['numero_maquina'],
            ':ser_maq' => $datosComp['serial_maquina'],
            ':ser_rout' => $datosComp['serial_router'],
            ':ser_ups' => $datosComp['serial_ups'],
            ':pendientes' => $datosComp['pendientes'],
            ':admin' => $datosComp['administrador_punto'],
            ':celular' => $datosComp['celular_encargado'],
            ':est_ini' => $datosComp['id_estado_inicial'],
            ':lat_fin' => $datosComp['latitud_fin'],
            ':lon_fin' => $datosComp['longitud_fin']
        ]);
    }

    private function actualizarDatosComplementariosLegacy($datos)
    {
        $sql = "UPDATE ordenes_servicio_complemento SET 
                numero_maquina = :numero_maquina,
                serial_maquina = :serial_maquina,
                serial_router = :serial_router,
                serial_ups = :serial_ups,
                pendientes = :pendientes,
                administrador_punto = :administrador_punto,
                celular_encargado = :celular_encargado,
                id_estado_inicial = :id_estado_inicial
                WHERE id_orden_servicio = :id_orden_servicio";
        $stmt = $this->conn->prepare($sql);
        unset($datos['novedad_estado_inicial']);
        return $stmt->execute($datos);
    }

    private function getModificacionesFile()
    {
        $dir = __DIR__ . '/../temp/';
        if (!file_exists($dir)) {
            mkdir($dir, 0777, true);
        }
        return $dir . 'modificaciones.json';
    }

    public function obtenerUltimaModificacion($idOrden)
    {
        $file = $this->getModificacionesFile();
        if (!file_exists($file)) {
            return null;
        }
        $data = json_decode(file_get_contents($file), true);
        return $data[$idOrden] ?? null;
    }

    public function actualizarFechaModificacion($idOrden)
    {
        $file = $this->getModificacionesFile();
        $data = [];
        if (file_exists($file)) {
            $data = json_decode(file_get_contents($file), true);
        }
        $data[$idOrden] = date('Y-m-d H:i:s');
        file_put_contents($file, json_encode($data));
        return true;
    }

    // ==========================================
    // NOVEDADES - FLUJO TECNICO
    // ==========================================

    /**
     * Guarda novedades seleccionadas por el tecnico.
     * Inserta en orden_servicio_novedad y actualiza ordenes_servicio.
     *
     * @param int   $idOrdenServicio
     * @param array $novedades IDs de tipo_novedad
     * @return bool
     */
    public function guardarNovedadesTecnico($idOrdenServicio, $novedades = [])
    {
        try {
            $this->conn->beginTransaction();
            // ELIMINAR las novedades previas (para que Guardar REEMPLACE, no duplique)
            $sqlDel = "DELETE FROM orden_servicio_novedad WHERE id_orden_servicio = :id_ord";
            $stmtDel = $this->conn->prepare($sqlDel);
            $stmtDel->execute([':id_ord' => $idOrdenServicio]);
            // INSERTAR la nueva seleccion (deduplicada: la PK compuesta no admite repetidos)
            if (!empty($novedades) && is_array($novedades)) {
                $novedades = array_values(array_unique(array_map('intval', $novedades)));
                $novedades = array_filter($novedades, function ($v) { return $v > 0; });
                // Se validan los IDs contra el catalogo ANTES de insertar: la tabla tiene
                // FK hacia tipo_novedad y un ID inexistente abortaria toda la transaccion.
                $novedades = $this->filtrarNovedadesValidas($novedades);
            }
            if (!empty($novedades) && is_array($novedades)) {
                $sqlIns = "INSERT INTO orden_servicio_novedad (id_orden_servicio, id_tipo_novedad) VALUES (:id_ord, :id_nov)";
                $stmtIns = $this->conn->prepare($sqlIns);
                foreach ($novedades as $idNov) {
                    $stmtIns->execute([':id_ord' => $idOrdenServicio, ':id_nov' => $idNov]);
                }
            }
            // ACTUALIZAR el flag en ordenes_servicio (NO se toca detalle_novedad: es un campo historico independiente)
            $tieneNov = empty($novedades) ? 0 : 1;
            $sqlUpd = "UPDATE ordenes_servicio SET tiene_novedad = :tiene_nov WHERE id_ordenes_servicio = :id_ord";
            $stmtUpd = $this->conn->prepare($sqlUpd);
            $stmtUpd->execute([':tiene_nov' => $tieneNov, ':id_ord' => $idOrdenServicio]);
            $this->conn->commit();
            return true;
        } catch (PDOException $e) {
            $this->conn->rollBack();
            error_log("Error guardarNovedadesTecnico: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Filtra una lista de IDs de novedad contra el catalogo vigente.
     * Descarta los que no existen o estan inactivos.
     *
     * @param array $ids
     * @return array IDs validos
     */
    public function filtrarNovedadesValidas($ids)
    {
        if (empty($ids) || !is_array($ids)) return [];

        $validas = [];
        foreach ($ids as $idNov) {
            $idNov = (int)$idNov;
            if ($idNov <= 0) continue;
            $verif = $this->verificarNovedad($idNov);
            if (!empty($verif['valido'])) $validas[] = $idNov;
        }
        return array_values(array_unique($validas));
    }

    /**
     * Obtiene los IDs de novedad guardados para una orden.
     *
     * @param int $idOrdenServicio
     * @return array IDs de tipo_novedad
     */
    public function obtenerNovedadesOrden($idOrdenServicio)
    {
        try {
            $sql = "SELECT id_tipo_novedad FROM orden_servicio_novedad WHERE id_orden_servicio = :id ORDER BY id_tipo_novedad ASC";
            $stmt = $this->conn->prepare($sql);
            $stmt->execute([':id' => $idOrdenServicio]);
            return array_map('intval', $stmt->fetchAll(PDO::FETCH_COLUMN));
        } catch (PDOException $e) {
            error_log("Error obtenerNovedadesOrden: " . $e->getMessage());
            return [];
        }
    }
    /**
     * Resuelve el valor final de 'tiene_novedad' para una orden.
     * Si ya existen novedades registradas en orden_servicio_novedad, manda ese valor
     * (evita que el guardado final del reporte las pise con 0).
     *
     * @param int    $idOrdenServicio
     * @param mixed  $valorPost       Valor enviado por el formulario (historico).
     * @param bool   $gestionada      Si el tecnico administro la lista de novedades
     *                                en esta sesion. En ese caso el flag refleja
     *                                EXCLUSIVAMENTE las filas actuales (0 si se
     *                                eliminaron todas).
     * @return int 1 o 0
     */
    public function resolverTieneNovedad($idOrdenServicio, $valorPost = 0, $gestionada = false)
    {
        $existentes = $this->obtenerNovedadesOrden($idOrdenServicio);
        if (!empty($existentes)) return 1;

        // La lista fue administrada explicitamente por el tecnico y quedo vacia:
        // no hay novedades, el flag debe quedar en 0.
        if ($gestionada) return 0;

        // Sin filas en orden_servicio_novedad: conservamos el flag historico de la orden
        // (por ejemplo, una novedad registrada como detalle libre en el reporte).
        $historico = $this->obtenerTieneNovedadOrden($idOrdenServicio);
        if ((int)$historico === 1) return 1;

        return (!empty($valorPost) && $valorPost !== '0') ? 1 : 0;
    }

    /**
     * Lee el flag tiene_novedad actual de la orden.
     *
     * @param int $idOrdenServicio
     * @return int 1 o 0
     */
    public function obtenerTieneNovedadOrden($idOrdenServicio)
    {
        try {
            $sql = "SELECT tiene_novedad FROM ordenes_servicio WHERE id_ordenes_servicio = :id LIMIT 1";
            $stmt = $this->conn->prepare($sql);
            $stmt->execute([':id' => $idOrdenServicio]);
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            return $row ? (int)$row['tiene_novedad'] : 0;
        } catch (PDOException $e) {
            error_log("Error obtenerTieneNovedadOrden: " . $e->getMessage());
            return 0;
        }
    }

    /**
     * Verifica si un tipo de novedad existe en el catalogo.
     *
     * @param int $idNov
     * @return array [valido, nombre]
     */
    public function verificarNovedad($idNov)
    {
        try {
            $sql = "SELECT id_tipo_novedad, nombre_novedad, estado FROM tipo_novedad WHERE id_tipo_novedad = :id LIMIT 1";
            $stmt = $this->conn->prepare($sql);
            $stmt->execute([':id' => $idNov]);
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            if ($row && (int)$row['estado'] === 1) {
                return ['valido' => true, 'nombre' => $row['nombre_novedad']];
            }
            return ['valido' => false, 'nombre' => null];
        } catch (PDOException $e) {
            error_log("Error verificarNovedad: " . $e->getMessage());
            return ['valido' => false, 'nombre' => null];
        }
    }

    // ==========================================
    // FUNCIONES PARA EL MÓDULO DE EDICIÓN
    // ==========================================

    // ==========================================
    // FUNCIONES PARA EL MÓDULO DE EDICIÓN
    // ==========================================

    public function obtenerReporteGuardado($idOrdenServicio)
    {
        // Consultamos directamente la orden y su complemento real
        // novedad_estado_inicial se agrega solo si la columna existe (ambientes sin migrar no se rompen)
        $extra = $this->columnaExiste('ordenes_servicio_complemento', 'novedad_estado_inicial') ? ', c.novedad_estado_inicial' : '';
        $sql = "SELECT r.*, 
                       c.numero_maquina, c.serial_maquina, c.serial_router, c.serial_ups, 
                       c.pendientes, c.administrador_punto, c.celular_encargado, c.id_estado_inicial{$extra}
                FROM ordenes_servicio r
                LEFT JOIN ordenes_servicio_complemento c ON r.id_ordenes_servicio = c.id_orden_servicio
                WHERE r.id_ordenes_servicio = :id";

        $stmt = $this->conn->prepare($sql);
        $stmt->execute([':id' => $idOrdenServicio]);
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function obtenerRepuestosGuardados($idOrdenServicio)
    {
        $sql = "SELECT ro.id_repuesto as id, r.nombre_repuesto as nombre, ro.cantidad, ro.origen 
                FROM orden_servicio_repuesto ro
                INNER JOIN repuesto r ON ro.id_repuesto = r.id_repuesto
                WHERE ro.id_orden_servicio = :id";

        $stmt = $this->conn->prepare($sql);
        $stmt->execute([':id' => $idOrdenServicio]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function actualizarReporteTecnico($datos)
    {
        $sqlInfo = "SELECT os.fecha_visita, os.id_punto, os.id_modalidad AS orden_modalidad, p.id_modalidad AS punto_modalidad, m.id_tipo_maquina
                FROM ordenes_servicio os
                LEFT JOIN punto p ON os.id_punto = p.id_punto
                LEFT JOIN maquina m ON os.id_maquina = m.id_maquina
                WHERE os.id_ordenes_servicio = :id_orden";
        $stmtInfo = $this->conn->prepare($sqlInfo);
        $stmtInfo->execute([':id_orden' => $datos['id_ordenes_servicio']]);
        $infoOrden = $stmtInfo->fetch(PDO::FETCH_ASSOC);

        $valorServicio = 0;
        $esFueraDelegacion = 0;
        $diasViaticos = 0;
        $valorViaticos = 0;
        $idModalidad = !empty($datos['id_modalidad']) ? (int)$datos['id_modalidad'] : (!empty($infoOrden['orden_modalidad']) ? (int)$infoOrden['orden_modalidad'] : (!empty($infoOrden['punto_modalidad']) ? (int)$infoOrden['punto_modalidad'] : 1));

        if ($infoOrden) {
            $anio = date('Y', strtotime($infoOrden['fecha_visita']));
            $idTipoMaquina = $infoOrden['id_tipo_maquina'];
            $idTipoMantenimiento = $datos['id_tipo_mantenimiento'];

            $sqlTarifa = "SELECT precio FROM tarifa 
                        WHERE id_tipo_maquina = :tipo_maq
                            AND id_tipo_mantenimiento = :tipo_manto
                            AND id_modalidad = :modalidad
                            AND año_vigencia = :anio
                        LIMIT 1";
            $stmtTarifa = $this->conn->prepare($sqlTarifa);
            $stmtTarifa->execute([
                ':tipo_maq' => $idTipoMaquina,
                ':tipo_manto' => $idTipoMantenimiento,
                ':modalidad' => $idModalidad,
                ':anio' => $anio
            ]);
            $resTarifa = $stmtTarifa->fetch(PDO::FETCH_ASSOC);
            if ($resTarifa && $resTarifa['precio'] !== false) {
                $valorServicio = floatval($resTarifa['precio']);
            }

            $delegacionesPrincipales = [1, 2, 3, 4, 5];
            $idDelegacionPunto = $this->obtenerIdDelegacionPunto($infoOrden['id_punto']);

            if ($idModalidad === 2 && $idDelegacionPunto > 0 && !in_array($idDelegacionPunto, $delegacionesPrincipales)) {
                $esFueraDelegacion = 1;

                $yaCobroHoy = $this->tecnicoYaCobroViaticosHoy(
                    $datos['id_tecnico'],
                    $infoOrden['fecha_visita'],
                    $datos['id_ordenes_servicio']
                );

                if (!$yaCobroHoy) {
                    $diasViaticos = 1;
                    $tarifaViatico = $this->obtenerValorParametro('Recargo_Servicios_Interurbanos');
                    $valorViaticos = $diasViaticos * $tarifaViatico;
                }
            }
        }

        $sql = "UPDATE ordenes_servicio SET 
                id_modalidad = :id_modalidad,
                valor_servicio = :valor_servicio,
                es_fuera_delegacion = :es_fuera,
                dias_viaticos = :dias_viaticos,
                valor_viaticos = :valor_viaticos,
                numero_remision = :numero_remision,
                hora_entrada = :hora_entrada,
                hora_salida = :hora_salida,
                tiempo_servicio = :tiempo_servicio,
                actividades_realizadas = :actividades_realizadas,
                id_estado_maquina = :id_estado_maquina,
                id_calificacion = :id_calificacion,
                id_tipo_mantenimiento = :id_tipo_mantenimiento,
                soporte_remoto = :soporte_remoto,
                tiene_novedad = :tiene_novedad,
                detalle_novedad = :detalle_novedad,
                repuestos_tecnico = :repuestos_tecnico
                WHERE id_ordenes_servicio = :id_ordenes_servicio AND id_tecnico = :id_tecnico";

        $stmt = $this->conn->prepare($sql);
        return $stmt->execute([
            ':id_modalidad' => $idModalidad,
            ':valor_servicio' => $valorServicio,
            ':es_fuera' => $esFueraDelegacion,
            ':dias_viaticos' => $diasViaticos,
            ':valor_viaticos' => $valorViaticos,
            ':numero_remision' => $datos['numero_remision'],
            ':hora_entrada' => $datos['hora_entrada'],
            ':hora_salida' => $datos['hora_salida'],
            ':tiempo_servicio' => $datos['tiempo_servicio'],
            ':actividades_realizadas' => $datos['actividades_realizadas'],
            ':id_estado_maquina' => $datos['id_estado_maquina'],
            ':id_calificacion' => $datos['id_calificacion'],
            ':id_tipo_mantenimiento' => $datos['id_tipo_mantenimiento'],
            ':soporte_remoto' => $datos['soporte_remoto'],
            ':tiene_novedad' => $datos['tiene_novedad'],
            ':detalle_novedad' => $datos['detalle_novedad'],
            ':repuestos_tecnico' => $datos['repuestos_tecnico'],
            ':id_ordenes_servicio' => $datos['id_ordenes_servicio'],
            ':id_tecnico' => $datos['id_tecnico']
        ]);
    }

    public function actualizarDatosComplementarios($datos)
    {
        if (!array_key_exists('novedad_estado_inicial', $datos)) {
            $datos['novedad_estado_inicial'] = null;
        }
        try {
            if (!$this->columnaExiste('ordenes_servicio_complemento', 'novedad_estado_inicial')) {
                return $this->actualizarDatosComplementariosLegacy($datos);
            }
            $sql = "UPDATE ordenes_servicio_complemento SET 
                numero_maquina = :numero_maquina,
                serial_maquina = :serial_maquina,
                serial_router = :serial_router,
                serial_ups = :serial_ups,
                pendientes = :pendientes,
                administrador_punto = :administrador_punto,
                celular_encargado = :celular_encargado,
                id_estado_inicial = :id_estado_inicial,
                novedad_estado_inicial = :novedad_estado_inicial
                WHERE id_orden_servicio = :id_orden_servicio";

            $stmt = $this->conn->prepare($sql);
            return $stmt->execute($datos);
        } catch (PDOException $e) {
            if (strpos($e->getMessage(), 'novedad_estado_inicial') !== false) {
                return $this->actualizarDatosComplementariosLegacy($datos);
            }
            throw $e;
        }
    }

    public function obtenerDetalleOrdenParaEdicion($idOrden)
    {
        $sql = "SELECT o.*, COALESCE(o.id_modalidad, p.id_modalidad, 1) AS id_modalidad, c.nombre_cliente, p.nombre_punto, p.direccion AS direccion_punto 
                FROM ordenes_servicio o
                LEFT JOIN cliente c ON o.id_cliente = c.id_cliente
                LEFT JOIN punto p ON o.id_punto = p.id_punto
                WHERE o.id_ordenes_servicio = :id";

        $stmt = $this->conn->prepare($sql);
        $stmt->execute([':id' => $idOrden]);
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    // --- NUEVA FUNCIÓN: Traer catálogo completo de repuestos ---
    public function obtenerTodosLosRepuestos()
    {
        try {
            $sql = "SELECT id_repuesto, nombre_repuesto, codigo_referencia 
                    FROM repuesto 
                    WHERE estado = 1 
                    ORDER BY nombre_repuesto ASC";
            $stmt = $this->conn->prepare($sql);
            $stmt->execute();
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (PDOException $e) {
            return [];
        }
    }


    public function eliminarEvidenciaPorTipo($idOrden, $tipoEvidencia)
    {
        try {
            // 1. Buscar las evidencias de ese tipo para borrar el archivo físico si existe
            $sqlSelect = "SELECT ruta_archivo FROM evidencia_servicio WHERE id_orden_servicio = :id_orden AND tipo_evidencia = :tipo";
            $stmtSelect = $this->conn->prepare($sqlSelect);
            $stmtSelect->execute([':id_orden' => $idOrden, ':tipo' => $tipoEvidencia]);
            $fotos = $stmtSelect->fetchAll(PDO::FETCH_ASSOC);

            foreach ($fotos as $foto) {
                $rutaFisica = __DIR__ . '/../../' . $foto['ruta_archivo'];
                if (file_exists($rutaFisica)) {
                    @unlink($rutaFisica);
                }
            }

            // 2. Eliminar el registro de la base de datos
            $sql = "DELETE FROM evidencia_servicio WHERE id_orden_servicio = :id_orden AND tipo_evidencia = :tipo";
            $stmt = $this->conn->prepare($sql);
            return $stmt->execute([':id_orden' => $idOrden, ':tipo' => $tipoEvidencia]);
        } catch (PDOException $e) {
            error_log("Error eliminarEvidenciaPorTipo: " . $e->getMessage());
            return false;
        }
    }

    // ==========================================
    // ACTUALIZACIÓN DE ÚLTIMA VISITA EN TABLA PUNTO
    // ==========================================

    /**
     * Actualiza la fecha de la última visita y el tipo de mantenimiento del punto.
     * Se usa cuando se GUARDA/Cierra un servicio (creación del reporte).
     *
     * @param int    $idPunto             ID del punto a actualizar
     * @param string $fechaVisita         Fecha de la visita (Y-m-d)
     * @param int    $idTipoMantenimiento ID del tipo de mantenimiento realizado
     * @return bool
     */
    public function actualizarUltimaVisitaPunto($idPunto, $fechaVisita, $idTipoMantenimiento)
    {
        try {
            $sql = "UPDATE punto SET 
                        fecha_ultima_visita = :fecha,
                        id_ultimo_tipo_mantenimiento = :tipo
                    WHERE id_punto = :id_punto";
            $stmt = $this->conn->prepare($sql);
            return $stmt->execute([
                ':fecha' => $fechaVisita,
                ':tipo' => $idTipoMantenimiento,
                ':id_punto' => $idPunto
            ]);
        } catch (PDOException $e) {
            error_log("Error actualizarUltimaVisitaPunto: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Actualiza SOLO el tipo de mantenimiento del punto, sin tocar la fecha de última visita.
     * Se usa cuando se EDITA un reporte ya finalizado.
     *
     * @param int $idPunto             ID del punto a actualizar
     * @param int $idTipoMantenimiento ID del tipo de mantenimiento realizado
     * @return bool
     */
    public function actualizarTipoMantenimientoPunto($idPunto, $idTipoMantenimiento)
    {
        try {
            $sql = "UPDATE punto SET 
                        id_ultimo_tipo_mantenimiento = :tipo
                    WHERE id_punto = :id_punto";
            $stmt = $this->conn->prepare($sql);
            return $stmt->execute([
                ':tipo' => $idTipoMantenimiento,
                ':id_punto' => $idPunto
            ]);
        } catch (PDOException $e) {
            error_log("Error actualizarTipoMantenimientoPunto: " . $e->getMessage());
            return false;
        }
    }

    // ==========================================
    // CICLO DE CONTINGENCIAS: RESTAURACIÓN AUTOMÁTICA
    // ==========================================

    /**
     * Restaura a Operativo las máquinas del punto cuando el técnico reporta
     * un estado final que indica que la máquina quedó funcionando.
     *
     * Regla de negocio (Opción A):
     *   - Solo se restaura si el estado final reportado es "OPERATIVA".
     *   - Si el técnico reporta "FUERA DE SERVICIO" (u otro estado), las
     *     máquinas permanecen con activo_operativo = 0 y volverán solas al
     *     panel de "Máquinas Fuera de Servicio" en la próxima programación.
     *   - Si la orden se elimina (técnico o administrador) sin reporte, nada
     *     se restaura: la máquina regresa igualmente al ciclo de contingencias
     *     gracias a los filtros NOT EXISTS (estado = 2) existentes.
     *
     * @param int      $idPunto         Punto atendido
     * @param int|null $idEstadoMaquina Estado final reportado (estado_maquina.id_estado)
     * @return array ['status' => bool, 'restauradas' => int, 'msg' => string]
     */
    public function restaurarMaquinasOperativasReporte($idPunto, $idEstadoMaquina)
    {
        try {
            $idPunto = (int) $idPunto;
            $idEstadoMaquina = (int) $idEstadoMaquina;

            if ($idPunto <= 0) {
                return ['status' => false, 'restauradas' => 0, 'msg' => 'Punto inválido; no se evaluó la restauración.'];
            }

            if ($idEstadoMaquina <= 0) {
                // Sin estado final no hay evidencia de reparación:
                // la máquina se mantiene fuera de servicio.
                return ['status' => true, 'restauradas' => 0, 'msg' => 'Sin estado final reportado; la máquina se mantiene fuera de servicio.'];
            }

            $stmtEstado = $this->conn->prepare("SELECT nombre_estado FROM estado_maquina WHERE id_estado = :id LIMIT 1");
            $stmtEstado->execute([':id' => $idEstadoMaquina]);
            $estado = $stmtEstado->fetch(PDO::FETCH_ASSOC);

            $nombre = strtoupper(trim((string) ($estado['nombre_estado'] ?? '')));
            $esOperativa = ($nombre !== ''
                && strpos($nombre, 'OPERATIV') !== false
                && strpos($nombre, 'INOPERATIV') === false);

            if (!$esOperativa) {
                return [
                    'status' => true,
                    'restauradas' => 0,
                    'msg' => 'El estado final (' . ($nombre !== '' ? $nombre : 'N/D') . ') no es operativo; la máquina vuelve al ciclo de contingencias.'
                ];
            }

            $sql = "UPDATE maquina
                    SET activo_operativo = 1, fecha_actualizacion = NOW()
                    WHERE id_punto = :id_punto
                      AND estado = 1
                      AND activo_operativo = 0";
            $stmt = $this->conn->prepare($sql);
            $stmt->execute([':id_punto' => $idPunto]);

            return [
                'status' => true,
                'restauradas' => $stmt->rowCount(),
                'msg' => 'Máquina(s) restaurada(s) a Operativo tras el reporte del técnico.'
            ];
        } catch (PDOException $e) {
            error_log('Error restaurarMaquinasOperativasReporte: ' . $e->getMessage());
            return ['status' => false, 'restauradas' => 0, 'msg' => 'No se pudo restaurar la máquina: ' . $e->getMessage()];
        }
    }
}

