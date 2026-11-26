# Estilos de los PDF

Los PDF se arman como HTML en el backend y Chrome (sin ventana) los convierte. Todos usan la línea gráfica de
inees.com.co (ver `frontend/DESIGN.md` › «Documentos PDF»):

- `src/main/java/co/inees/mantenimientos/core/PdfMarca.java`: letra Archivo incrustada, banda azul noche, pie con el
  número de página, íconos Lucide y logos.
- `src/main/resources/plantillas/marca/marca-pdf.css`: hoja común (clases `mx-*`).
- `src/main/resources/plantillas/marca/pdf-tailwind.css`: Tailwind **ya compilado** con la paleta de la marca, para las
  plantillas escritas con clases de Tailwind (reporte ejecutivo, técnico diario, inventario y parqueaderos). Antes
  se cargaba de `cdn.tailwindcss.com` al generar cada PDF; ahora no depende de internet.

## Cuándo recompilar `pdf-tailwind.css`

Cada vez que una plantilla use una clase de Tailwind que no estaba antes. Desde esta carpeta:

```
compilar.bat
```

(o `node ../../frontend/node_modules/tailwindcss/lib/cli.js -c tailwind.config.js -i entrada.css -o ../src/main/resources/plantillas/marca/pdf-tailwind.css --minify`).
La paleta sale de `frontend/tailwind.config.js`; aquí solo se cambia `orange` (ocre) y los pesos de la letra.

## Letra

`plantillas/marca/Archivo-var.ttf` (Archivo variable, Omnibus-Type) bajo la licencia SIL Open Font License 1.1:
`plantillas/marca/Archivo-OFL.txt`.

## Revisar el diseño

Con la variable de entorno `INEES_PDF_HTML=<carpeta>`, el backend guarda en esa carpeta el HTML de cada PDF antes de
convertirlo (se puede abrir en Chrome para ajustar estilos). Sin la variable no guarda nada.
