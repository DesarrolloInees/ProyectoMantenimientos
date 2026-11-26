# Superficie: Hoy del motorizado (inicio, nivel 3) + menú lateral

Mode: Operate

Ruta `/inicio` para el rol Técnico de Campo (nivel 3) y el armazón (barra superior y menú lateral) de todas las
pantallas que abre el motorizado. Escena física: el motorizado en la calle, a pleno sol, con el celular en una mano
entre un punto y otro, a veces con guantes. Por eso fondo claro y frío, contraste alto y objetivos de 48–56 px.

Pedido del usuario (23-11-2026): «en la primera pantalla solo las cosas importantes para el desarrollo de su labor
diaria, y a un costado el menú desplegable con lo otro para añadir cosas»; «que se vea interactivo», «que no se vea
tan IA», «intuitiva», se pueden usar librerías. Decidido con el usuario: primera pantalla = jornada + próximo punto +
servicios de hoy; lo que guarda hora y GPS se confirma deslizando; marca inees.com.co desde el motorizado.

## Direction contract

THESIS: El día del motorizado es una sola ruta que avanza: lo que sigue ocupa la pantalla y todo lo demás espera en
el menú. Rechaza el tablero de tarjetas iguales con conteos del mes y la lista de accesos con íconos.

OWN-WORLD: Barra y banda azul noche #072942 con el logo «sobre azul»; el avance del día dibujado con las franjas
inclinadas del corte de la nube (un segmento por servicio: verde de Automatización hecho, blanco el actual, blanco
tenue pendiente). Trabajo sobre fondo frío #F2F5F8, paneles blancos con borde 1 px #E0E6EC y radio 12. Acción
principal verde de la nube #2D7F3E; selección y estado actual en azul de la nube #0B5591. Números de parada en cuadros
de radio 6. Archivo con ancho 108 % en títulos. Íconos Lucide de trazo 2. Menú lateral azul noche desde la derecha.

STORY: El motorizado abre y lee «Hola, Edinson», la fecha y cuántos servicios lleva. Marca la entrada deslizando,
ve su siguiente punto con dirección, máquina y tipo de servicio, toca «Cómo llegar» (Google Maps) y al llegar desliza
«Iniciar servicio» para ir al reporte. Abajo ve el resto del día; en el menú registra parqueadero, horas extra,
servicio extra o inventario y consulta sus historiales y su mes.

FIRST VIEWPORT: En 375×667: barra de 56 px (logo a la izquierda, botón «Menú» a la derecha); banda con saludo de
26 px, fecha y franjas con «3 de 10 hechos». Debajo, el panel de jornada (deslizador azul noche si falta la entrada;
una fila compacta con la hora y «Corregir» si ya está). Luego el panel «Siguiente punto»: cuadro de parada, nombre
del punto a 19 px, cliente y ciudad, dirección, máquina, tipo, «Cómo llegar» y el deslizador verde «Iniciar servicio»
a todo el ancho como acción principal.

FORM: Ruta del día con tarjeta del siguiente punto (1.ª de mi lista); deslizar para confirmar, menú lateral y hoja de
detalle con resorte y arrastre para cerrar (Motion), vibración al confirmar. seed: none (no roll: pedido
precisamente especificado por el usuario y mundo fijado por la marca).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
