<?php
if (!defined('ENTRADA_PRINCIPAL')) die("Acceso denegado.");

class ordenReporteModelo
{
    private $conn;

    public function __construct($db)
    {
        $this->conn = $db;
    }

    // --- 1. REPORTE CLÁSICO DE SERVICIOS ---
    public function obtenerServiciosPorRango($fechaInicio, $fechaFin, $tipoMant = 'todos')
    {
        // 1. Armamos las condiciones dinámicas según la selección
        $filtroSql = "";
        
        if ($tipoMant === 'basico') {
            $filtroSql = " AND (LOWER(tman.nombre_completo) LIKE '%basico%' OR LOWER(tman.nombre_completo) LIKE '%básico%' OR (LOWER(tman.nombre_completo) LIKE '%preventivo%' AND LOWER(tman.nombre_completo) NOT LIKE '%profundo%' AND LOWER(tman.nombre_completo) NOT LIKE '%completo%'))";
        } elseif ($tipoMant === 'profundo') {
            $filtroSql = " AND (LOWER(tman.nombre_completo) LIKE '%profundo%' OR LOWER(tman.nombre_completo) LIKE '%completo%')";
        } elseif ($tipoMant === 'correctivo') {
            $filtroSql = " AND (LOWER(tman.nombre_completo) LIKE '%correctivo%' OR LOWER(tman.nombre_completo) LIKE '%reparacion%')";
        } elseif ($tipoMant === 'fallido') {
            $filtroSql = " AND (LOWER(tman.nombre_completo) LIKE '%fallido%' OR LOWER(tman.nombre_completo) LIKE '%fallido%')";
        } elseif ($tipoMant === 'garantia') {
            $filtroSql = " AND (LOWER(tman.nombre_completo) LIKE '%garantia%' OR LOWER(tman.nombre_completo) LIKE '%garantia%')";
        }
            
        $sql = "SELECT 
                o.id_ordenes_servicio, o.numero_remision, o.fecha_visita,
                o.hora_entrada, o.hora_salida, o.tiempo_servicio, o.valor_servicio,
                
                (SELECT MAX(o2.valor_viaticos) 
                    FROM ordenes_servicio o2 
                    WHERE o2.id_tecnico = o.id_tecnico 
                    AND o2.fecha_visita = o.fecha_visita) as valor_viaticos,
                    o.actividades_realizadas as que_se_hizo,
                
                tman.nombre_completo as txt_servicio,
                
                m.device_id, tm.nombre_tipo_maquina,
                
                COALESCE(c_directo.nombre_cliente, c_maq.nombre_cliente) as nombre_cliente,
                COALESCE(p_directo.nombre_punto, p_maq.nombre_punto) as nombre_punto,
                COALESCE(d_directo.nombre_delegacion, d_maq.nombre_delegacion) as delegacion,

                -- ZONA Y MUNICIPIO DEL PUNTO (datos de la tabla punto)
                COALESCE(NULLIF(p_directo.zona, ''), NULLIF(p_maq.zona, '')) as zona,
                COALESCE(mu_directo.nombre_municipio, mu_maq.nombre_municipio) as municipio,

                CASE 
                    WHEN o.id_modalidad = 1 THEN 'URBANO'
                    WHEN o.id_modalidad = 2 THEN 'INTERURBANO'
                    ELSE 'NO DEFINIDO'
                END as tipo_zona,

                t.nombre_tecnico, 
                tman.nombre_completo as tipo_servicio,
                em.nombre_estado as estado_maquina, cal.nombre_calificacion,

                -- TRAEMOS LAS NOVEDADES AL REPORTE DE SERVICIOS (Opcional, pero útil)
                IFNULL(
                    (SELECT GROUP_CONCAT(tn.nombre_novedad SEPARATOR ', ')
                    FROM orden_servicio_novedad osn
                    JOIN tipo_novedad tn ON osn.id_tipo_novedad = tn.id_tipo_novedad
                    WHERE osn.id_orden_servicio = o.id_ordenes_servicio)
                , '') as nombres_novedades,

                IFNULL(
                    (SELECT GROUP_CONCAT(
                        CONCAT(r.nombre_repuesto, ' (', osr.origen, ')', IF(osr.cantidad>1, CONCAT(' x', osr.cantidad), ''))
                        SEPARATOR ', ')
                    FROM orden_servicio_repuesto osr
                    JOIN repuesto r ON osr.id_repuesto = r.id_repuesto
                    WHERE osr.id_orden_servicio = o.id_ordenes_servicio)
                , '') as repuestos_texto

                FROM ordenes_servicio o
                LEFT JOIN maquina m ON o.id_maquina = m.id_maquina
                LEFT JOIN tipo_maquina tm ON m.id_tipo_maquina = tm.id_tipo_maquina
                LEFT JOIN tecnico t ON o.id_tecnico = t.id_tecnico
                LEFT JOIN tipo_mantenimiento tman ON o.id_tipo_mantenimiento = tman.id_tipo_mantenimiento
                LEFT JOIN estado_maquina em ON o.id_estado_maquina = em.id_estado
                LEFT JOIN calificacion_servicio cal ON o.id_calificacion = cal.id_calificacion
                LEFT JOIN punto p_maq ON m.id_punto = p_maq.id_punto
                LEFT JOIN cliente c_maq ON p_maq.id_cliente = c_maq.id_cliente
                LEFT JOIN delegacion d_maq ON p_maq.id_delegacion = d_maq.id_delegacion
                LEFT JOIN cliente c_directo ON o.id_cliente = c_directo.id_cliente
                LEFT JOIN punto p_directo ON o.id_punto = p_directo.id_punto
                LEFT JOIN delegacion d_directo ON p_directo.id_delegacion = d_directo.id_delegacion
                LEFT JOIN municipio mu_maq ON p_maq.id_municipio = mu_maq.id_municipio
                LEFT JOIN municipio mu_directo ON p_directo.id_municipio = mu_directo.id_municipio
                
                WHERE o.fecha_visita BETWEEN ? AND ?
                AND o.estado = 1
                $filtroSql
                ORDER BY t.nombre_tecnico ASC, o.fecha_visita ASC, o.hora_entrada ASC";

        $stmt = $this->conn->prepare($sql);
        $stmt->execute([$fechaInicio, $fechaFin]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    // --- 2. NUEVO REPORTE DE NOVEDADES (CORREGIDO) ---
    public function obtenerNovedadesPorRango($fechaInicio, $fechaFin)
    {
        // 🔥 CAMBIO CLAVE: Agregamos GROUP_CONCAT y GROUP BY al final
        $sql = "SELECT 
                GROUP_CONCAT(tn.nombre_novedad SEPARATOR ', ') as nombre_novedad,
                o.actividades_realizadas as observacion,
                o.fecha_visita,
                o.numero_remision,
                m.device_id,
                tm.nombre_tipo_maquina,
                t.nombre_tecnico,
                
                COALESCE(c_directo.nombre_cliente, c_maq.nombre_cliente) as nombre_cliente,
                COALESCE(p_directo.nombre_punto, p_maq.nombre_punto) as nombre_punto,
                COALESCE(d_directo.nombre_delegacion, d_maq.nombre_delegacion) as delegacion

                FROM ordenes_servicio o
                -- UNIMOS CON LA TABLA PIVOTE PRIMERO
                INNER JOIN orden_servicio_novedad osn ON o.id_ordenes_servicio = osn.id_orden_servicio
                -- LUEGO UNIMOS CON EL CATÁLOGO DE NOVEDADES
                INNER JOIN tipo_novedad tn ON osn.id_tipo_novedad = tn.id_tipo_novedad

                LEFT JOIN maquina m ON o.id_maquina = m.id_maquina
                LEFT JOIN tipo_maquina tm ON m.id_tipo_maquina = tm.id_tipo_maquina
                LEFT JOIN tecnico t ON o.id_tecnico = t.id_tecnico
                LEFT JOIN punto p_maq ON m.id_punto = p_maq.id_punto
                LEFT JOIN cliente c_maq ON p_maq.id_cliente = c_maq.id_cliente
                LEFT JOIN delegacion d_maq ON p_maq.id_delegacion = d_maq.id_delegacion
                LEFT JOIN cliente c_directo ON o.id_cliente = c_directo.id_cliente
                LEFT JOIN punto p_directo ON o.id_punto = p_directo.id_punto
                LEFT JOIN delegacion d_directo ON p_directo.id_delegacion = d_directo.id_delegacion
                
                WHERE o.fecha_visita BETWEEN ? AND ?
                AND o.estado = 1
                
                -- ESTO ES LO QUE AGRUPA LAS FILAS REPETIDAS EN UNA SOLA
                GROUP BY o.id_ordenes_servicio
                
                ORDER BY o.fecha_visita ASC, t.nombre_tecnico ASC";

        $stmt = $this->conn->prepare($sql);
        $stmt->execute([$fechaInicio, $fechaFin]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
}