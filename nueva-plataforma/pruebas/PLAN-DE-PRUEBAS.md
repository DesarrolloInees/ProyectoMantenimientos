# Plan de pruebas — INEES Técnicos (plataforma de mantenimientos)

Versión 1 · 26-11-2026 · Rama `V2-angular-springboot` (Spring Boot + Angular sobre `inees_mantenimientos`)

## 1. Objetivo

Comprobar, de forma automática y repetible, que cada funcionalidad de la plataforma responde como debe para cada rol:
que la API no falla, que cada rol ve exactamente lo que le corresponde, que todas las pantallas cargan bien en el
equipo donde se usan, que los documentos (Excel y PDF) salen completos, y que los procesos de trabajo de punta a punta
— en especial el día del motorizado — dejan los datos correctos en la base.

La suite se corre después de cada cambio de código, de permisos o de despliegue. Una corrida completa (379 pruebas)
tarda unos 5 minutos en un equipo local.

## 2. Alcance

**Dentro:** backend (346 endpoints en 153 páginas), control de acceso por rol (tabla `rutas` + `rol_permisos`),
frontend (95 pantallas + 16 de catálogos), experiencia del motorizado en celular, ingreso y recuperación de
contraseña, descargas de Excel y PDF, y los flujos de trabajo listados en la sección 6.

**Fuera (se prueban a mano, ver sección 9):** entrega real de correos y mensajes de Telegram, la mejora de texto con
IA, tareas programadas (cron), la precisión real del GPS, el uso sin conexión y la importación de archivos reales de
Prosegur.

## 3. Roles y usuarios de prueba

La preparación crea un usuario por rol (prefijo `zz_qa_`, correo `@prueba.invalid`) y los quita al terminar:

| Rol | Nivel | Usuario de prueba | Equipo en que se prueba |
| --- | --- | --- | --- |
| Administrador (SuperUsuario) | 1 | `zz_qa_admin` | Escritorio 1440 px |
| Técnico motorizado | 3 | `zz_qa_tecnico` (+ técnico «ZZ QA TECNICO») | Celular 390 px, táctil, GPS |
| Prosegur | 4 | `zz_qa_prosegur` | Escritorio |
| Supervisor de motorizados | 5 | `zz_qa_supervisor` | Escritorio |
| Cambio de contraseña obligatorio | 1 | `zz_qa_forzado` | Escritorio |

Con escritura, además: dos servicios programados hoy al técnico de prueba (copiados de un servicio real: mismo
cliente, punto y máquina) y cuatro remisiones DISPONIBLES (990001–990004).

## 4. Estrategia: capas de prueba

| Capa | Proyecto | Qué asegura | Cómo |
| --- | --- | --- | --- |
| Salud | `salud` | La plataforma responde, sirve el frontend y protege la API | HTTP directo |
| API | `api` | Ningún endpoint de lectura falla con 5xx; cada página está activa en `rutas`; el JSON es válido | Todos los GET de la referencia de endpoints, como administrador |
| Permisos | `permisos` | Cada rol pasa exactamente donde dice la base y se le niega lo demás | Matriz rol × página (4 × 147), con el método y la acción reales de cada página |
| Pantallas de oficina | `pantallas-oficina` | Cada pantalla permitida carga sin errores ni 5xx, con contenido, título, íconos Lucide y sin desborde; las negadas llevan a «no tiene acceso» | Navegador, por rol |
| Pantallas del motorizado | `pantallas-motorizado` | Hoy, menú lateral y cada pantalla del técnico en celular | Navegador móvil con GPS |
| Adaptación | `adaptable` | Sin desborde a 360/390/768/1024/1280/1440 px; barra con desplegables, menú lateral, tablas | Navegador a varios tamaños |
| Acceso | `acceso` | Ingreso, errores, mostrar contraseña, cierre de sesión, cambio obligatorio, recuperación | Interfaz |
| Descargas | `descargas` | Cada Excel/PDF sale con el formato correcto, se abre y no viene vacío | Valida el archivo (firma `%PDF`, libro .xlsx legible) |
| Sin parámetro | `sin-parametros` | Las pantallas que necesitan un id, abiertas directamente, llevan a un lugar válido | Navegador |
| Flujos | `flujos` | Los procesos de punta a punta escriben lo correcto en la base | Interfaz + verificación en la base (solo con escritura) |

En las capas de solo lectura el navegador **bloquea** cualquier petición que escribiría datos (guardar, eliminar,
enviar, marcar, aprobar…) y la anota en el reporte: así se detecta también una pantalla que escribe al abrirse.

## 5. Revisiones que pasa cada pantalla

1. Sin errores de JavaScript sin capturar.
2. Sin respuestas 5xx de la API mientras carga.
3. No queda en blanco: el contenido tiene texto.
4. El título correcto en la banda azul (oficina) o en la barra (motorizado).
5. Todos los íconos son de Lucide (ningún glifo de Font Awesome sin traducir).
6. Sin desborde lateral en el ancho de la prueba.
7. Sin emoji usados como íconos en la interfaz (el texto que escriben los usuarios no cuenta).
8. Diálogos, errores de consola y escrituras bloqueadas quedan anotados para revisión.

## 6. Casos por módulo

Identificadores: `SAL` salud · `API` endpoints · `PER` permisos · `PAN-O`/`PAN-M` pantallas · `ADA` adaptación ·
`ACC` acceso · `DES` descargas · `SPA` sin parámetro · `FLU-*` flujos de escritura.

| Módulo | Automatizado | Casos |
| --- | --- | --- |
| Ingreso y sesión | Sí | SAL-03…09, ACC-01…11 |
| Inicio por rol (admin, supervisor, Prosegur, técnico) | Sí | PAN-O-01, PAN-M-01, ACC-05/06 |
| Navegación (barra, desplegables, menú lateral, cuenta) | Sí | ADA-02…04, PAN-M-02/03 |
| Permisos por rol | Sí | SAL-07, PER-01 (4 roles), PAN-O-03, PAN-M-05 |
| Catálogos (8: calificación, delegación, estado de máquina, modalidad, técnico, tipo de mantenimiento, tipo de máquina, tipo de usuario) | Sí | API, PAN-O-02, FLU-CAT (crear, editar, eliminar) y FLU-CAT-UI |
| Usuarios | Sí | PAN-O-02, FLU-USU-01…03 (crear, primer ingreso con cambio obligatorio, eliminar) |
| Clientes, máquinas, puntos, repuestos, tarifas | Lectura | API, PAN-O-02 · escritura: pendiente (fase 2) |
| Remisiones e inventario de técnicos | Lectura | API, PAN-O-02 · uso de remisión en FLU-MOT-04 · asignación y devoluciones: fase 2 |
| Servicios: gestionar, buscar, editar | Lectura | API, PAN-O-02 · «Reporte de servicios» en lote: fase 2 |
| Día del motorizado | Sí | FLU-MOT-01…08: entrada con GPS, iniciar servicio (teclado y gesto), reporte con firma, remisión usada, avance del día, PDF, aislamiento entre técnicos |
| Parqueaderos | Sí | FLU-REG-01/02/05, DES-05/06 |
| Horas extra | Sí | FLU-REG-03/04/06 (registro y aprobación), DES-03/04 |
| Turnos | Lectura | PAN-O-02, DES-01/02 · marcar entrada en FLU-MOT-02 |
| Cronómetro | Lectura | PAN, DES-07/08 · iniciar/finalizar: fase 2 |
| Programación (crear, consolidado, mapa, planeación) | Lectura | API, PAN-O-02 · crear una programación: fase 2 |
| Transporte | Lectura | API, PAN-O-02 · crear/editar: fase 2 |
| Costos (motorizados y administrativos) | Lectura | API, PAN-O-02 · crear/editar: fase 2 |
| Reportes (ejecutivo, técnico, tipos por día, facturación, inventario, simples) | Sí (lectura) | API, PAN-O-02, DES-09…14, DES-17 |
| PDF por servicio y ZIP de PDF | Parcial | DES-15, FLU-MOT-07 · ZIP por lotes: fase 2 |
| Importaciones (Excel Prosegur, estado de máquinas, municipios, CSV) | Lectura | PAN-O-02 · con archivos: fase 2 / manual |
| Supervisor (panel en vivo, alertas logísticas) | Lectura | PAN-O-02 (envío de alertas: manual) |
| Solicitar inventario | Lectura | PAN-M-04 (el envío manda correo: manual) |
| Recuperación de contraseña | Sí | ACC-10/11 (el correo real: manual) |
| Pantallas con parámetro abiertas sin él | Sí | SPA-01 |
| Adaptación a pantallas | Sí | ADA-01 (6 anchos × 8 pantallas), ADA-06 (4 tamaños del celular) |

## 7. Datos y entorno

- **Entorno:** instalación local (backend en `localhost:8081`, MariaDB local). Configuración en `.env.pruebas`.
- **Escritura protegida:** los flujos solo corren con `PRUEBAS_ESCRITURA=1` y contra localhost. La base se respalda
  antes (`mariadb-dump`, ~3 s) y se restaura después; las fotos que suben las pruebas se borran.
- **Datos reconocibles:** nombres «ZZ QA …», usuarios `zz_qa_*`, facturas `ZZQA-…`, remisiones 99000x.
- **Inventario automático:** endpoints, pantallas y permisos salen del propio código y de la base, así que la suite
  crece sola con la plataforma.

## 8. Criterios de aceptación

- Una corrida está **aprobada** si no hay pruebas fallidas. Las omitidas deben tener su razón escrita en el reporte.
- Un 5xx, una pantalla en blanco, un permiso de más o de menos, o un documento que no abre, es falla bloqueante.
- Las anotaciones (escrituras al abrir, errores de consola, títulos propios) se revisan pero no bloquean.

## 9. Pruebas manuales (no automatizables o con efectos externos)

| Qué | Por qué es manual | Cómo |
| --- | --- | --- |
| Correo de recuperación y de solicitud de inventario | Envía correos reales | En un entorno con SMTP de pruebas, a una bandeja propia |
| Alertas por Telegram y cron de alertas | Envía mensajes reales | Con un bot y chat de pruebas |
| Mejorar texto con IA | Llama a un servicio externo con costo | Con clave de prueba |
| GPS real y uso en la calle | Depende del dispositivo | Celular real, al sol, con datos móviles |
| Importación de archivos reales de Prosegur | Archivos con datos reales | Copia de prueba de la base |
| Revisión visual de los PDF | El contenido se valida, el diseño se mira | Abrir cada PDF de DES-02…17 |

## 10. Hallazgos (lista viva)

Primera corrida completa: 26-11-2026, instalación local, 375 pruebas. Última: 01-12-2026, 379 pruebas (377 bien,
2 omitidas por C-01), tras portar los cambios V-11.02…V-11.10 de main y con la base del 30-11-2026. Los hallazgos abiertos están marcados en su
prueba con `test.fail(…, 'Hallazgo H-xx')`: la suite queda en verde mientras sigan abiertos y avisa («pasó
inesperadamente») cuando se corrigen, para quitar la marca.

| Id | Severidad | Hallazgo | Dónde | Prueba | Estado |
| --- | --- | --- | --- | --- | --- |
| H-01 | Media | «Atender servicio», «Editar reporte de servicio» y «Editar complementos de orden» abiertos sin número de orden (enlace guardado, pestaña recargada) muestran el aviso y hacen `history.back()`: sin historial, la pestaña queda en blanco. Debería llevar a Hoy / Mi programación o a la lista de servicios. | `frontend/.../tecnico/tecnico-reporte.ts` (2 lugares), `orden/servicio-editar.ts` | SPA-01 (5 casos) | Abierto |
| H-02 | Baja | Los catálogos no limitan el largo del nombre: con más caracteres que la columna (p. ej. 20 en calificación) la API responde «Error al guardar en base de datos.» en vez de explicar el límite, y el campo de la pantalla no tiene `maxlength`. | `CatalogosController` + `admin/catalogos.ts` | FLU-CAT-LARGO | Abierto |
| O-01 | Observación | Con varios PDF generándose a la vez, uno que solo tarda ~4 s pasó de 60 s. Causa: cada PDF abre su propio Chrome sin ventana (`core/Pdf.java`, `--virtual-time-budget=15000`) y varios a la vez compiten por el procesador; ya pasaba antes del cambio de diseño de los PDF (con el jar anterior, 9 PDF en paralelo tardaron 2 min 10 s). Con varios usuarios de oficina descargando a la vez, la espera crece. Opciones: reutilizar un Chrome con una fila de trabajos o limitar la concurrencia. | Generación de PDF | — (se vio en PER-01 con descargas en paralelo) | Confirmado, sin corregir |
| C-01 | Conocido | `cronometroExcel` y `cronometroPdf` no están en la tabla `rutas` (tampoco en PHP): inalcanzables a propósito; la pantalla usa `cronometroReportes?accion=excel/pdf`. | `CronometroController` | API (2 omitidas con su razón) | Por diseño |

Comportamientos verificados que conviene conservar:

- La recuperación de contraseña responde lo mismo para un correo registrado y uno que no (no revela quién existe).
- El técnico no recibe datos de órdenes de otros técnicos (FLU-MOT-08) ni puede descargar PDF de servicios: es de la oficina (PER-01).
- Una sesión abierta no se reemplaza llamando a `/api/login` (SAL-09).

## 11. Cómo agregar pruebas

- **Nueva pantalla o endpoint:** se incluye solo (sale de `app.routes.ts` y de la referencia de endpoints; regenere
  `documentacion/07-endpoints.md`).
- **Nuevo flujo de escritura:** un archivo `pruebas/1x-flujo-*.spec.ts` con `test.skip(!ENTORNO.escritura, …)` y
  `mode: 'serial'`; use los ayudantes de `soporte/interfaz.ts` (listas con búsqueda, firma, deslizadores, foto de prueba)
  y verifique en la base con `soporte/db.ts`.
- **Excepción conocida:** documéntela en la prueba con su razón (como los dos endpoints del cronómetro en `02-api`).
