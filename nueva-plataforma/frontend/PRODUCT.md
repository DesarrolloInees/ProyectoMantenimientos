# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Oficina** (Super Administrador, Administrador, Supervisor de motorizados): en computador de escritorio, a diario.
  Programan y controlan los servicios, manejan inventario, remisiones, personal, costos, reportes y administración.
- **Motorizados (Técnico de Campo, nivel 3)**: en el celular, en la calle y muchas veces a pleno sol, entre un punto
  y otro, a veces con guantes o con el celular en la mano sobre la moto. Marcan la entrada, siguen sus servicios del
  día, llegan a cada punto y registran el servicio paso a paso con fotos, repuestos y novedades.
- Confirmado (12-11-2026): los dos públicos pesan igual en las decisiones de diseño.
- Confirmado (23-11-2026): la primera pantalla del motorizado muestra solo lo de su labor diaria (jornada, próximo
  punto y servicios de hoy); lo demás (registrar parqueadero, horas extra, servicio extra, inventario, historiales)
  va en un menú lateral desplegable.

## Product Purpose

Plataforma interna de INEES S.A.S. para el mantenimiento de máquinas de manejo de efectivo (Prosegur y otros clientes)
en Colombia: de la programación del servicio al motorizado en campo, el servicio registrado con evidencia, y los
reportes, la facturación y los costos que salen de ahí. Reemplaza a la aplicación PHP anterior sobre la misma base de
datos. Éxito: el motorizado sabe en segundos qué sigue y lo hace sin saltarse pasos; la oficina controla el día sin
hojas de cálculo aparte.

## Operating Context

- Día del motorizado: marcar entrada (hora y GPS) → ver sus servicios del día → ir al punto (Google Maps) → iniciar el
  servicio (guarda hora de llegada y GPS) → reporte del servicio con fotos, repuestos y novedad → siguiente punto.
  Ocasionalmente: parqueadero, horas extra, servicio extra pedido en sitio, solicitud de inventario.
- Delegaciones en todo el país; los motorizados trabajan con datos móviles.
- Documentos que salen de la plataforma: PDF de cada servicio, reportes técnico y ejecutivo, Excel de programación.

## Capabilities and Constraints

- Rama `V2-angular-springboot`: Angular 22 con Tailwind; backend Spring Boot que porta 1:1 los controladores PHP;
  misma base `inees_mantenimientos` sin cambios de esquema; permisos por la tabla `rutas` de PHP.
- Idioma: español de Colombia; fechas dd/mm/aaaa; horas en 24 h.
- Iniciar un servicio o marcar la entrada guarda hora y GPS: se confirman deslizando el pulgar (decidido 23-11-2026).
- Pendiente: modo sin conexión para el celular.

## Brand Commitments

- Línea gráfica de **inees.com.co** (pedido del usuario el 12-11-2026, reconfirmado el 23-11-2026 «desde el
  motorizado»): kit de marca «INEES Secure Ai Systems» — azul noche #072942, azul de la nube #0B5591, verde de la nube
  #2D7F3E, verde de Automatización #4BA844, grafito #182A36, azul claro #368ABA solo para detalles; tipografía
  Archivo; recurso gráfico de las tres franjas diagonales del corte de la nube; logos `public/marca/inees-logo.svg`
  (sobre claro) e `inees-logo-sobre-azul.svg`.
- Se aplicó primero a la experiencia del motorizado (23-11-2026) y el 26-11-2026 a toda la plataforma: ingreso,
  pantallas de oficina y pantallas internas del motorizado (ver DESIGN.md › Oficina).
- Los colores de estado conservan su significado con tonos de la marca; rojo y ámbar solo para alertas reales.

## Evidence on Hand

- Logos SVG y favicon del sitio público inees.com.co en `public/marca/`.
- Datos reales de operación en la copia local de `inees_mantenimientos`; los servicios 13594–13603 de EdinsonR son de
  prueba (se borran con `limpiar_servicios_prueba.sql` en `C:\Users\PERSONAL\inees-local`).

## Product Principles

1. El trabajo primero: la marca se reconoce en los detalles, nunca a costa de la tarea.
2. El celular se usa al sol y en movimiento: contraste alto, objetivos grandes, una acción principal a la vez.
3. Lo que guarda hora o ubicación se confirma con un gesto deliberado, nunca con un toque accidental.
4. Ningún paso se salta y todo queda con evidencia: la interfaz muestra en qué paso y en qué estado está cada cosa.
5. Lo que funciona en PHP se mantiene; lo nuevo se explica en el lenguaje de la operación.
