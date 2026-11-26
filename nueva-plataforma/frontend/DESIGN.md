---
name: INEES Técnicos — plataforma de mantenimientos
description: El kit de marca de inees.com.co en toda la plataforma: la app de campo del motorizado (celular, al sol), el ingreso y las pantallas de oficina (escritorio, a diario).
colors:
  azul-noche: "#072942"
  azul-noche-oscuro: "#041b2c"
  azul-nube: "#0b5591"
  azul-nube-oscuro: "#08426f"
  azul-tinte: "#e8f0f7"
  azul-claro: "#368aba"
  verde-nube: "#2d7f3e"
  verde-nube-oscuro: "#236431"
  verde-automatizacion: "#4ba844"
  verde-tinte: "#e9f4eb"
  tinta: "#0f1f2c"
  tinta-2: "#435260"
  mut: "#5c6976"
  linea: "#e0e6ec"
  linea-2: "#c7d0d9"
  fondo: "#f2f5f8"
  superficie: "#ffffff"
  sobre-azul: "#c3d3e1"
  sobre-azul-2: "#9fb6c9"
  error: "#c2362b"
  error-texto: "#8f2219"
  error-fondo: "#fbe9e7"
  azul-borde: "#cddff0"
  ambar: "#e09a0b"
  ambar-oscuro: "#b97305"
  ambar-tinte: "#fef3c7"
  ambar-texto: "#92570a"
  serie-1: "#0b5591"
  serie-2: "#c8782a"
  serie-3: "#368aba"
  serie-4: "#4ba844"
  serie-5: "#6b4f8f"
  serie-6: "#1f6b34"
  serie-otros: "#c7d0d9"
typography:
  saludo:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 600
    fontStretch: "110%"
    letterSpacing: "-0.022em"
  punto:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 600
    fontStretch: "104%"
  titulo-panel:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
  cuerpo:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
  secundario:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
  etiqueta-grupo:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    letterSpacing: "0.07em"
  titulo-pagina:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 600
    fontStretch: "108%"
    letterSpacing: "-0.02em"
  cifra:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 600
    fontStretch: "106%"
  titulo-vacio:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 600
  titulo-jornada:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 600
  boton:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
  navegacion:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "14.5px"
    fontWeight: 500
  dato:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
  pie:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
  minimo-heredado:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "10px"
    fontWeight: 400
rounded:
  chip: "6px"
  parada: "6px"
  aviso: "8px"
  boton: "10px"
  panel: "12px"
  hoja: "16px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
components:
  boton-principal:
    backgroundColor: "{colors.verde-nube}"
    textColor: "{colors.superficie}"
    rounded: "{rounded.boton}"
    height: "52px"
  boton-secundario:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.azul-nube}"
    rounded: "{rounded.boton}"
    height: "52px"
  deslizador:
    backgroundColor: "{colors.verde-nube}"
    textColor: "{colors.superficie}"
    rounded: "{rounded.boton}"
    height: "56px"
  deslizador-entrada:
    backgroundColor: "{colors.azul-noche}"
    textColor: "{colors.superficie}"
    rounded: "{rounded.boton}"
    height: "56px"
  panel:
    backgroundColor: "{colors.superficie}"
    rounded: "{rounded.panel}"
    padding: "16px"
  barra:
    backgroundColor: "{colors.azul-noche}"
    textColor: "{colors.superficie}"
    height: "56px"
  menu-lateral:
    backgroundColor: "{colors.azul-noche}"
    textColor: "{colors.superficie}"
    width: "min(340px, 88vw)"
  chip:
    backgroundColor: "{colors.fondo}"
    textColor: "{colors.tinta-2}"
    rounded: "{rounded.chip}"
  barra-oficina:
    backgroundColor: "{colors.azul-noche}"
    textColor: "{colors.sobre-azul}"
    height: "56px"
  desplegable:
    backgroundColor: "{colors.superficie}"
    rounded: "{rounded.panel}"
    padding: "6px"
  cifra:
    backgroundColor: "{colors.superficie}"
    rounded: "{rounded.panel}"
    padding: "16px"
---

# Design System: INEES Técnicos — plataforma de mantenimientos

## Overview

La app de campo es el lado de trabajo de **inees.com.co**: el mismo kit de marca (azul noche, azul y verde de la nube,
Archivo) para que se reconozca la empresa, pero se comporta como una herramienta que se usa en la calle, a pleno sol y
con una mano. Un solo principio ordena todo: **lo que sigue ocupa la pantalla; lo demás espera en el menú**.

Alcance: desde el 26-11-2026 **toda la plataforma** habla esta línea: el motorizado (23-11), el ingreso (26-11, ver la
sección al final) y las pantallas de oficina (26-11, ver «Oficina»). Código: variables de marca en `:root`
(`src/styles.css`), motorizado en `src/motorizado.css` (clases `m-*`) y `src/app/motorizado/`, ingreso en
`src/acceso.css` (`ac-*`), oficina en `src/oficina.css` (`o-*`) y `src/app/layout/`. Las pantallas portadas de PHP
siguen escritas con clases de Tailwind: la paleta de Tailwind apunta a la marca (ver «Pantallas heredadas»).

## Colors

Restringido con un marco comprometido: la barra, la banda del día y el menú lateral en azul noche cargan la marca; el
trabajo ocurre en paneles blancos sobre fondo frío `#F2F5F8`.

- **Azul noche** `#072942`: barra, banda del saludo, menú lateral, número de la parada actual, nombres de punto.
- **Azul de la nube** `#0B5591`: lo actual y lo seleccionado (estado «En curso» / «Siguiente», enlace activo del menú,
  botón secundario, enlaces).
- **Verde de la nube** `#2D7F3E`: la acción principal (deslizar para iniciar, continuar servicio) y lo terminado.
- **Verde de Automatización** `#4BA844`: solo sobre azul noche (franjas hechas, franjas del enlace activo).
- **Texto sobre azul** `#C3D3E1` (≈10:1) y `#9FB6C9` para etiquetas de grupo; nunca gris neutro sobre azul.
- Rojo solo para errores reales y acciones destructivas (`#C2362B` sobre `#FBE9E7`, texto `#8F2219`).
- Ámbar solo para avisos reales: pendiente, por revisar, novedad (`#E09A0B`; tinte `#FEF3C7` con texto `#92570A`).
  Nunca como color de «editar» ni de categoría.

## Typography

Una sola familia, **Archivo** con eje de ancho (cargada de Google Fonts con `wdth 100..125`). Los títulos van en 600
con `font-stretch` 104–110 % y tracking negativo, cercanos al nombre INEES; los datos en Archivo normal con cifras
tabulares (horas, conteos, «3 de 10»). Escala fija: saludo 26 · punto 19 · título de vacío 18 · título de jornada 17 ·
cuerpo y datos 15 · secundario 13 · etiqueta de grupo del menú 11 en mayúsculas.

Los nombres de punto y cliente vienen en mayúsculas desde la base: se muestran tal cual, con `overflow-wrap: anywhere`
y recorte a dos líneas en la lista.

## Layout

Celular primero: columna única de 560 px máx. con márgenes de 12 px; la barra de Hoy se alinea a esa columna
(`.m-barra-angosta`), la de las demás pantallas llega a 1200 px. Orden de Hoy: banda del día → jornada →
siguiente punto → servicios de hoy (pendientes numerados; terminados abajo con ✓). Objetivos de toque ≥ 44 px;
acciones principales de 52–56 px.

Adaptación (verificada el 23-11-2026 en 320, 360, 390, 740×360, 768 y 1280 px, sin desborde lateral):
- **≥ 720 px** (celular acostado, tableta, escritorio): Hoy pasa a dos columnas de hasta 1040 px — jornada y
  siguiente punto a la izquierda, la lista del día a la derecha. Sin lista (día vacío, error, carga) queda una
  columna centrada de 592 px.
- **Alto ≤ 500 px acostado**: barra de 48 px y banda compacta (saludo 20 px) para que el trabajo quede a la vista.
- **Pantallas heredadas dentro del armazón** (`.m-main`): margen de 16 px (sus encabezados usan `-mx-4 -mt-4`),
  encabezados `sticky top-0` pegados debajo de la barra, y las clases `text-[8–11px]` y `small` suben a 11.5–12 px.
- **Una sola navegación**: la franja azul de las pantallas heredadas (`bg-blue-800 sticky top-0`) y el encabezado
  morado del historial técnico se funden con la barra: sin segunda flecha ni título repetido; quedan el subtítulo
  (p. ej. «Orden #13598 | 24/11/2026») alineado bajo el título de la barra y las acciones a la derecha.
- **Tablas** (`app-dt-arriba` / `app-dt-abajo`, en `styles.css`): con puntero táctil, controles de 40 px y letra de
  16 px en la búsqueda (evita el zoom de iOS).
- El armazón debe ser `ChangeDetectionStrategy.Eager`: aloja pantallas portadas de PHP que asignan campos después de
  un `await`; con OnPush quedaban en blanco.

## Elevation & Depth

Sombras tintadas con azul noche: `--sombra-1` en paneles, `--sombra-2` solo en el panel del siguiente punto (es lo que
sobresale). El menú y la hoja proyectan sombra hacia el contenido y oscurecen el fondo con `rgb(4 27 44 / .56)`.

## Components

### Deslizar para confirmar (`app-deslizar`)
Para todo lo que guarda hora y GPS: marcar entrada (azul noche) e iniciar servicio (verde). Pista de 56 px con texto
centrado; pulgar blanco de 48 px con flecha. Se confirma al pasar el 82 % del recorrido: el pulgar llega al final con
resorte, el celular vibra y queda «ocupado» con un indicador girando mientras responde el servidor; si falla, vuelve
al inicio y el error aparece debajo, en línea. Lo recorrido deja ver las franjas diagonales. Un toque en la pista hace
asomar el pulgar para enseñar el gesto. Con teclado, Enter o Espacio confirman.

### Franjas del día (firma)
El avance del día se dibuja como el corte diagonal de la nube: un segmento inclinado (`skewX(-32deg)`) por servicio,
verde de Automatización hecho, blanco el actual, blanco al 20 % pendiente. Solo donde hay avance real.

### Parada
Cuadro de 32 px y radio 6 con el número del servicio en el día: azul noche relleno = el actual; contorno gris =
pendiente; verde con ✓ = terminado. El mismo número en la tarjeta, la lista y la hoja.

### Paneles y lista
Panel blanco, borde 1 px `#E0E6EC`, radio 12. La lista del día son filas dentro de un solo panel (sin tarjetas
anidadas), de 64 px mínimo, con el estado en la línea secundaria en azul de la nube.

### Menú lateral (`app-menu-lateral`)
Entra desde la derecha con resorte; se cierra con la X, tocando el fondo, con Escape o arrastrándolo hacia la derecha.
Arriba el nombre, el cargo y el resumen del mes; luego **Registrar** (entrada, servicio extra, parqueadero, hora
extra, solicitar inventario) y **Consultar** (programación, inventario, historiales). Las opciones se filtran por los
permisos de la tabla `rutas`. El enlace activo lleva fondo azul de la nube y tres franjas verdes a la derecha.

### Hoja de detalle
Cada fila de la lista abre una hoja desde abajo (radio 16) con dirección, servicio, máquina, «Cómo llegar» y el
deslizador; en los terminados, llegada, salida y duración. Se cierra arrastrando desde el asa, con la X, el fondo o
Escape, y devuelve el foco a la fila.

### Estados
Carga con esqueleto (no spinner); vacío que enseña qué hacer («Agregar servicio extra», «Ver otro día»); terminado
con ✓ verde; error con «Reintentar». Al volver a la app (p. ej. desde Google Maps) la lista se actualiza sola.

## Motion

Motion (`motion` 14.11.1) anima valores con un solo resorte (rigidez 520, amortiguación 46: ≈220 ms, sin rebote
visible) para el menú, la hoja y el deslizador; el arrastre sigue al dedo y la velocidad al soltar decide si cierra.
Con `prefers-reduced-motion` todo salta al destino y se apagan latido, brillo y giros. No hay animaciones de entrada
de página.

## Iconography

Un solo juego en toda la plataforma: Lucide (`lucide` 1.70.0), trazo 2.
- Lo nuevo usa `app-icono` (se empaquetan solo los registrados en `src/app/motorizado/icono.ts`).
- Las pantallas heredadas que todavía escriben `<i class="fas fa-…">` se traducen en vivo con
  `src/app/shared/iconos-lucide.ts` (instalado en `app.ts`): un observador pinta el SVG de Lucide dentro de cada `<i>`,
  también los que llegan por innerHTML (avisos, SweetAlert) o cambian de clase, y `i[data-ico]::before` esconde el
  glifo de Font Awesome. El mapa cubre los 230 nombres usados (26-11-2026); un ícono nuevo de Font Awesome sin
  traducción conserva su glifo hasta que se agregue al mapa.
- El ícono que abre un título (`h1`/`h2`) va en una caja de azul tinte de radio 10, como en los paneles del
  motorizado; sobre azul noche, la caja es un velo blanco.
- Sin emoji ni caracteres como íconos en ninguna pantalla (se quitaron ~190 el 26-11-2026).

## Do's and Don'ts

### Do
- Una sola acción principal por panel, verde; lo que guarda hora o GPS se desliza, no se toca.
- Mantener el mismo número de parada en tarjeta, lista y hoja.
- Errores en línea, junto a la acción, con la causa y qué hacer.
- Tematizar lo que dibuja el navegador: selección azul noche, foco azul claro de 3 px.

### Don't
- No poner etiquetas pequeñas encima de los títulos ni tarjetas dentro de tarjetas.
- No usar rojo ni ámbar como decoración o categoría.
- No abrir modales para lo que cabe en línea; el menú y la hoja son capas que se descartan con gesto.
- No volver a poner el resumen del mes en la primera pantalla: vive en el menú (decisión del usuario).

## Oficina

Escena: administración, supervisor de motorizados y Prosegur, en el computador de escritorio, a diario y por horas;
muchas tablas y formularios. Mismo mundo que el motorizado, con la densidad de una herramienta de escritorio.

- **Barra** (`app-layout`, `.o-barra`): azul noche de 56 px, logo «sobre azul» y los mismos grupos del menú de
  siempre (decidido con el usuario el 26-11-2026: barra superior, no columna lateral). Grupos en `#C3D3E1` a 14,5 px;
  el grupo de la pantalla actual va en blanco con las tres franjas verdes debajo. Desplegables blancos (radio 12,
  sombra 2) que abren al pasar el mouse y con clic o teclado; Escape y el clic fuera los cierran; al navegar no se
  reabren hasta que el mouse sale de la barra. Administración va en dos columnas por secciones (Personas y accesos,
  Maestros, Costos, Tipos, Importar y cargar). A la derecha, avatar con iniciales y el menú de cuenta.
- **Menos de 1280 px**: los grupos pasan al menú lateral del motorizado (`app-menu-oficina`, clases `m-menu*`), con
  los grupos como acordeones y abierto el de la pantalla actual.
- **Banda del título** (`.o-titular`): el título de la pantalla (24 px, blanco) va en una banda azul noche que
  continúa la barra, con las tres franjas del corte de la nube en el borde derecho: barra y título son un solo marco,
  como en el motorizado y el ingreso. Las franjas azules heredadas con flecha y título (`bg-blue-800 sticky top-0
  z-40`) se funden con la banda: quedan su subtítulo y sus acciones.
- **Contenido**: fondo `#F2F5F8`, paneles blancos hasta 1680 px. Pie de 12 px.
- **Tablas** (`app-dt-arriba` / `app-dt-abajo`): búsqueda con ícono a la izquierda («Buscar en la tabla»), «Filas» a la
  derecha; pie corto «1–10 de 245 · filtrado de 300» y páginas con flechas (la actual en azul de la nube). Táctil:
  controles de 44 px y búsqueda a 16 px.
- **Inicio** (`paginas/inicio/inicio.ts`): banda azul noche con «Hola, Nombre», la fecha y las cifras del mes en
  línea (como «3 de 10 hechos» del motorizado, no tarjetas de cifras), y las tres franjas del ingreso saliendo del
  borde derecho. Debajo, paneles con filas (ícono en caja tintada, título, descripción, flecha): Servicios con
  «Crear servicio» verde como única acción principal, Reportes y Configuración (atajos). Supervisor: dos columnas
  (Gestión y Repuestos a la izquierda, Reportes a la derecha) para que no queden huecos. Prosegur: un panel con
  «Consultar servicios».
- **Cifras de resumen** (`.o-cifra`, `styles.css`): panel blanco con ícono en caja tintada por estado (verde hecho,
  azul información, ámbar por revisar, rojo rechazado), etiqueta de 13 px y número de 24 px en azul noche. Reemplazan
  las tarjetas con degradado.
- **Botones**: guardar, enviar y subir en verde; buscar, filtrar y navegar en azul de la nube; exportar PDF y
  cancelar en blanco con borde; Excel en verde. Editar en tinte azul; eliminar y anular en tinte rojo (nunca bloques
  rojos ni ámbar).
- **Avisos**: en línea, fondo tintado y radio 8, sin franja de color a la izquierda. Los avisos flotantes
  (`shared/notificaciones.ts`) son tarjetas blancas con el ícono en un círculo tintado por tipo. SweetAlert2 y
  flatpickr están tematizados en `styles.css` (botón principal azul de la nube, cancelar blanco con borde, fondo
  `rgb(4 27 44 / .56)`).

## Pantallas heredadas: paleta de Tailwind

Las ~45 pantallas portadas de PHP no se reescribieron a mano: `tailwind.config.js` hace que cada familia de Tailwind
sea su equivalente de la marca, así `bg-blue-600` ya es azul de la nube y `text-gray-500` es `#5C6976`.

- gray/slate/zinc/neutral/stone → grises fríos (`100` fondo, `200` línea, `300` línea 2, `500` mut, `600` tinta 2,
  `800` grafito, `900` tinta). Como **fondo**, `gray-700/800/900` son azul noche: los encabezados de tabla y las
  franjas oscuras cargan la marca.
- blue/indigo/sky/cyan/purple/violet → azul (`500` azul claro, `600` azul de la nube, `700` oscuro, `800` azul
  noche). green/emerald/teal/lime → verde (`400` Automatización, `600` verde de la nube). red/rose/pink/fuchsia →
  rojo de error. yellow/amber → ámbar. orange queda como Tailwind (estados que ya lo usaban).
- Radios: `rounded` 6, `md` 8, `lg` 10, `xl`/`2xl` 12, `3xl` 16. Sombras tintadas con azul noche. `font-bold`
  pesa 650 y `font-mono` es Archivo con cifras tabulares.
- Etiquetas `label.uppercase` y títulos `h2/h3.uppercase` se muestran en minúscula de 13 px como en el ingreso;
  `text-[8–10px]` suben a 10–11 px (en el motorizado, a 11,5–12 px).
- Lo nuevo usa las clases `m-*`/`o-*` o los colores `marca-*` de Tailwind, no la paleta remapeada.

## Gráficas

`shared/marca.ts` trae la paleta y `temaGraficas(Chart)` (Archivo, tinta `#5C6976`, rejilla `#E0E6EC`, globo azul
noche). Paleta categórica en orden fijo, validada sobre blanco (luminosidad, croma, daltonismo entre vecinas, visión
normal y contraste ≥ 3:1): azul de la nube `#0B5591`, ocre `#C8782A`, azul claro `#368ABA`, verde de Automatización
`#4BA844`, violeta apagado `#6B4F8F`, verde oscuro `#1F6B34`; «Otros» `#C7D0D9`. Una serie sola va en azul de la
nube. Los estados (bien, revisar, mal) usan verde, ámbar y rojo y nunca se reciclan como serie. Nunca dos ejes: en el reporte
ejecutivo, «Productividad por técnico» son dos gráficas de barras horizontales (servicios realizados y horas de
servicio), una fila de 26 px por técnico con el nombre en horizontal. Las cifras de cabecera del reporte usan
`.o-cifra`; el rojo aparece solo si hay puntos críticos.

## Ingreso y recuperación de contraseña

Alcance (26-11-2026): `/login`, `/solicitarCodigo`, `/mensajeEnviado`, `/resetPassword` y `/cambiarPassword`. La
plataforma se presenta como **INEES Técnicos**. Código: `src/app/paginas/login/acceso.ts` (armazón compartido),
`login.ts`, `recuperacion.ts` y `src/acceso.css` (clases `ac-*`; las variables, la letra, la selección y el foco
vienen de `.m-app`). Brief: `.impeccable/surfaces/src-app-paginas-login-login-ts.md`.

- **Composición «campo azul con hoja»**: campo azul noche con el logo «sobre azul», «INEES Técnicos», la fecha y la
  hora (dd/mm/aaaa · 24 h, cifras tabulares) y las tres franjas del corte de la nube; el contenido va en una hoja
  blanca. Celular: la hoja queda abajo (radio 16 arriba), al alcance del pulgar, y las franjas salen de detrás de
  ella por la derecha. Escritorio (≥ 960 px): la hoja es una columna pegada a la derecha (420 px; 480 px desde
  1200 px) con radio 16 a la izquierda, y las franjas cruzan el campo desde `max(300px, 46%)` hasta perderse bajo
  ella. Celulares bajos (≤ 700 px de alto): el campo se encoge para que el botón quede a la vista.
- **Escala propia**: nombre 34 px en el celular (26 px en celulares bajos) y `clamp(56px, 5.4vw, 80px)` en escritorio,
  ancho 115 %; bajada 19 px solo en escritorio; título de la hoja 24/28 px; ayuda 15; campos 16 (evita el zoom de
  iOS) y código de 6 dígitos 20 con espaciado; botón 17; etiquetas, errores y enlaces secundarios 14; pie 12.
- **Campos** de 52 px, borde `#C7D0D9`, hover `#9FB6C9`, foco azul de la nube con anillo azul claro; el
  autocompletado del navegador se pinta de blanco. «Mostrar/Ocultar» es un botón de texto de 44 px dentro del campo.
- **Estados**: campo vacío → borde y texto de error bajo el campo; error del servidor o sin conexión → `.m-error`
  encima del botón, y la contraseña queda seleccionada para reescribirla; Bloq Mayús → aviso azul; éxito
  (`?success=`) → aviso verde. Requisitos de contraseña nueva: círculo gris pendiente, ✓ verde cumplido (el rojo solo
  para «no coinciden»).
- **Firma en movimiento**: mientras verifica o guarda, las tres franjas recorren el botón (1,4 s, en bucle); con
  `prefers-reduced-motion` quedan quietas en el centro. No hay otras animaciones: sin fondo animado ni entradas.
- Se quitaron del login anterior: partículas, degradado animado, vidrio, código Konami y el aviso de Escape.

## Documentos PDF

Alcance (26-11-2026): los 11 PDF de la plataforma, con **exactamente la misma información** que antes (verificado
comparando el texto de cada PDF antes y después): reporte técnico de servicio, rendimiento de flota (cronómetro),
horas extra, parqueaderos, registro de turnos, reporte de operación de transporte, servicios del día por técnico,
inventario, reporte ejecutivo, y en el navegador (pdfmake) la lista y los reportes gerenciales de facturación.

- **Código**: backend `core/PdfMarca.java` (piezas comunes) + `plantillas/marca/marca-pdf.css` (clases `mx-*`) + la hoja
  propia de cada reporte; las plantillas con clases de Tailwind usan `plantillas/marca/pdf-tailwind.css`, compilada con la
  misma paleta remapeada del frontend (ver `backend/pdf-estilos/LEEME.md`; ya no se carga Tailwind de internet, que dejaba
  el reporte ejecutivo sin estilos). Frontend: `shared/pdf-marca.ts` para pdfmake.
- **Banda azul noche** en la primera página, de borde a borde: logo «sobre azul» (el reporte de servicio conserva el logo
  de Transbank que ya llevaba, como sello: decisión del usuario), título en Archivo 600 ancho 112 % a 21 pt, datos del
  documento a la derecha (remisión, fecha, rango) y las tres franjas del corte de la nube saliendo por el borde derecho.
  Los márgenes laterales los pone el cuerpo (`@page` lateral 0) para que la banda sangre; arriba 13 mm salvo la primera
  página. Las plantillas al 80 % (`zoom`) llevan `mx-zoom`, que compensa margen y banda.
- **Letra**: Archivo incrustada en cada PDF (variable 100–900 en el backend; instancias estáticas Regular y SemiBold en
  `public/marca/fuentes` para pdfmake). Cifras tabulares en todo.
- **Pie**: «Página N de M» a la derecha; a la izquierda y al centro, solo los textos que el reporte ya tenía
  («DOCUMENTO CONFIDENCIAL», «CONTROL DE INVENTARIO», el período).
- **Tablas**: encabezado azul noche con texto blanco en mayúsculas de 6,5–7,5 pt, filas en cebra `#F7F9FB`, líneas
  `#E0E6EC`, contenedor con radio 2,4 mm. Totales en azul tinte o en una franja azul noche.
- **Estados**: verde = cumplido / aprobado, ámbar = aceptable / pendiente, rojo solo para crítico, rechazado, fallidos y
  novedades. Series de gráficas con la paleta categórica de «Gráficas».
- **Íconos**: Lucide en SVG (`plantillas/marca/iconos.json`) en lugar de los emojis de las plantillas PHP.
- **Depuración**: con `INEES_PDF_HTML=<carpeta>` el backend guarda el HTML de cada PDF antes de convertirlo.
