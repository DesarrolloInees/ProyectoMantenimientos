-- =====================================================================================
-- Flujo guiado del servicio en campo (técnico / motorizado)            2026-12-01
-- -------------------------------------------------------------------------------------
-- El técnico diligencia cada servicio en 20 pasos obligatorios y en orden, desde que
-- llega al punto hasta que sale («ORDEN EN QUE SE DEBERIAN DILIGENCIAR LOS SERVICIOS»).
--
-- Cambio ADITIVO: no toca columnas existentes. El PHP de main sigue funcionando igual:
--   1. Tabla nueva orden_servicio_flujo: avance del técnico en cada servicio y los datos
--      que no existían (ingreso en 5 min, horas de ingreso e inicio de la intervención,
--      validación del fallido, fallas reportadas, limpieza, registro documental, soporte
--      de Prosegur sin respuesta). Al terminar, el resto de datos se escribe en las tablas
--      de siempre (ordenes_servicio, ordenes_servicio_complemento, evidencias, repuestos).
--   2. evidencia_servicio.tipo_evidencia admite 'soporte' (foto del chat o la llamada a
--      Prosegur cuando el soporte remoto no contesta en 15 minutos).
--
-- Se puede ejecutar más de una vez.
-- =====================================================================================

CREATE TABLE IF NOT EXISTS orden_servicio_flujo (
  id_orden_servicio        INT(11)      NOT NULL COMMENT 'Servicio (ordenes_servicio) que se está diligenciando',
  paso_actual              TINYINT(4)   NOT NULL DEFAULT 1 COMMENT 'Paso en pantalla (1-20 del instructivo); 21 = terminado',
  fallido                  TINYINT(1)   NOT NULL DEFAULT 0 COMMENT '1 = no dieron ingreso o no dejaron intervenir',
  hora_llegada             DATETIME     NULL COMMENT 'Llegada al punto (deslizar «iniciar servicio», con GPS)',
  ingreso_5_min            TINYINT(1)   NULL COMMENT 'Paso 1: 1 = dieron ingreso en los primeros 5 minutos, 0 = no',
  hora_respuesta_ingreso   DATETIME     NULL COMMENT 'Cuándo respondió el paso 1',
  hora_ingreso             DATETIME     NULL COMMENT 'Paso 2: ingreso al punto (la toma el servidor)',
  fallido_validado_con     VARCHAR(80)  NULL COMMENT 'Paso 3: persona con la que se validó el fallido',
  fallido_motivo           TEXT         NULL COMMENT 'Paso 3: motivo del fallido',
  hora_inicio_intervencion DATETIME     NULL COMMENT 'Paso 4: inicio de la intervención (la toma el servidor)',
  fallas_reportadas        TEXT         NULL COMMENT 'Paso 7: fallas verificadas o que reporta el cliente',
  limpieza_realizada       TINYINT(1)   NOT NULL DEFAULT 0 COMMENT 'Paso 10: la intervención empezó por la limpieza',
  registro_documental      TINYINT(1)   NOT NULL DEFAULT 0 COMMENT 'Paso 11: hizo el registro documental',
  sin_componentes_motivo   VARCHAR(255) NULL COMMENT 'Paso 13: por qué un correctivo no cambió componentes',
  hora_contacto_soporte    DATETIME     NULL COMMENT 'Paso 17: cuándo se comunicó con soporte remoto de Prosegur',
  soporte_contesto         TINYINT(1)   NULL COMMENT 'Paso 17: 1 = contestó, 0 = no contestó en 15 min (foto de evidencia)',
  hora_salida              DATETIME     NULL COMMENT 'Paso 20: salida del punto (la toma el servidor, con GPS)',
  datos                    LONGTEXT     NULL COMMENT 'JSON con lo diligenciado que al terminar pasa a las tablas del servicio',
  creado_en                TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en           TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_orden_servicio),
  CONSTRAINT fk_flujo_orden FOREIGN KEY (id_orden_servicio) REFERENCES ordenes_servicio (id_ordenes_servicio) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci
  COMMENT='Avance paso a paso del técnico en cada servicio (flujo guiado en campo)';

ALTER TABLE evidencia_servicio
  MODIFY tipo_evidencia ENUM('antes','componentes','despues','remision','firma','soporte') NOT NULL COMMENT 'Tipo de imágen que se está almacenando ';
