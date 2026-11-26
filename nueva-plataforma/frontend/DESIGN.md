---
name: INEES Mantenimientos — experiencia del motorizado
description: El kit de marca de inees.com.co aplicado a la app de campo del motorizado (nivel 3), en el celular y al sol.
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
---

# Design System: INEES Mantenimientos — experiencia del motorizado

## Overview

La app de campo es el lado de trabajo de **inees.com.co**: el mismo kit de marca (azul noche, azul y verde de la nube,
Archivo) para que se reconozca la empresa, pero se comporta como una herramienta que se usa en la calle, a pleno sol y
con una mano. Un solo principio ordena todo: **lo que sigue ocupa la pantalla; lo demás espera en el menú**.

Alcance (23-11-2026): pantalla Hoy (`/inicio` del nivel 3), el armazón (barra y menú lateral) de todas las pantallas
que abre el motorizado y el formulario de entrada. Las pantallas de oficina conservan la línea anterior y se pasarán
después. Código: `src/motorizado.css` (todas las clases `m-*`, con las variables en `.m-app`) y `src/app/motorizado/`.

## Colors

Restringido con un marco comprometido: la barra, la banda del día y el menú lateral en azul noche cargan la marca; el
trabajo ocurre en paneles blancos sobre fondo frío `#F2F5F8`.

- **Azul noche** `#072942`: barra, banda del saludo, menú lateral, número de la parada actual, nombres de punto.
- **Azul de la nube** `#0B5591`: lo actual y lo seleccionado (estado «En curso» / «Siguiente», enlace activo del menú,
  botón secundario, enlaces).
- **Verde de la nube** `#2D7F3E`: la acción principal (deslizar para iniciar, continuar servicio) y lo terminado.
- **Verde de Automatización** `#4BA844`: solo sobre azul noche (franjas hechas, franjas del enlace activo).
- **Texto sobre azul** `#C3D3E1` (≈10:1) y `#9FB6C9` para etiquetas de grupo; nunca gris neutro sobre azul.
- Rojo solo para errores reales (`#C2362B` sobre `#FBE9E7`, texto `#8F2219`). Ámbar no se usa todavía aquí.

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

Lucide (`lucide` 1.70.0), trazo 2, a través de `app-icono` (solo se empaquetan los íconos registrados en
`src/app/motorizado/icono.ts`). Sin emoji ni caracteres como íconos. Font Awesome sigue en las pantallas de oficina.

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
