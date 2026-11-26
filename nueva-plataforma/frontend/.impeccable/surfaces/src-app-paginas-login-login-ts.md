---
version: 1
slug: "src-app-paginas-login-login-ts"
primary_target: "src/app/paginas/login/login.ts"
related_targets: ["src/app/paginas/login/recuperacion.ts","src/app/paginas/login/acceso.ts","src/acceso.css"]
---

# Superficie: Ingreso (login) y recuperación de contraseña

Mode: Operate

Rutas `/login`, `/solicitarCodigo`, `/mensajeEnviado`, `/resetPassword` y `/cambiarPassword` (cambio obligatorio después
de ingresar). Las usan los dos públicos: la oficina en el computador y el motorizado en el celular, en la calle, a
veces al sol. Se entra una o pocas veces al día; lo que importa es entrar rápido y sin dudas.

Pedido del usuario (26-11-2026): «mejorar la presentación del login, que se vea más profesional». Decidido con el
usuario: la plataforma se presenta como **INEES Técnicos**; se quitan partículas, fondo animado, código Konami y el
aviso de Escape; las cuatro pantallas de recuperación pasan a la misma línea. Se conservan: ver contraseña, aviso de
Bloq Mayús, Enter para ingresar y el mensaje de éxito que llega en `?success=`.

## Direction contract

THESIS: El ingreso es la puerta de una herramienta de trabajo: la marca ocupa el campo azul y el formulario es una
hoja blanca al alcance del pulgar. Rechaza el vidrio sobre degradado animado y la tarjeta genérica flotando al centro.

OWN-WORLD: Campo azul noche #072942 con el logo «sobre azul», «INEES Técnicos» en Archivo 600 ancho 115 % y las tres
franjas inclinadas del corte de la nube (verde de Automatización #4BA844, azul de la nube #0B5591 y azul de la nube
al 45 %) cruzando el campo hasta perderse bajo la hoja. Hoja blanca de radio 16; campos de 52 px con borde #C7D0D9 y
radio 10, foco azul de la nube con anillo azul claro; acción principal verde de la nube #2D7F3E; enlaces azul de la
nube. Errores en línea con `.m-error`. Íconos Lucide de trazo 2.

STORY: El técnico abre la app por la mañana, ve el campo azul con la fecha y la hora, escribe usuario y contraseña
en la hoja y toca Ingresar (o Enter). Mientras verifica, las franjas recorren el botón. Si algo falla, el error
aparece en línea junto al campo o encima del botón, con la causa y qué hacer. Si olvidó la contraseña, la misma
pantalla cambia el contenido de la hoja: correo → código enviado → nueva contraseña → de vuelta al ingreso con el
aviso verde.

FIRST VIEWPORT: 1440×900: campo azul a la izquierda (logo arriba; «INEES Técnicos» a 76 px abajo con una línea de lo
que hace la plataforma, la fecha y la hora en cifras tabulares; franjas grandes cruzando hacia la derecha) y una
columna blanca de 480 px pegada a la derecha con radio 16 a la izquierda: «Ingresar», ayuda, Usuario, Contraseña
con «Mostrar», botón verde a todo el ancho y «¿Olvidaste tu contraseña?»; pie con INEES S.A.S. 390×844: campo azul
arriba con logo, nombre en una línea y fecha · hora; la hoja blanca anclada abajo con radio 16 arriba y el
formulario donde llega el pulgar.

FORM: Campo azul con hoja (estructura repartida 2 de 7; seed:59f1d055e8df416b). Firma: las tres franjas del corte de
la nube, quietas y grandes en el campo, y en movimiento dentro del botón mientras verifica.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
