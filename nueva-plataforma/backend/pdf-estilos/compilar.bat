@echo off
REM Compila la hoja de Tailwind de los PDF con la paleta de la marca (ver LEEME.md).
REM Requiere haber corrido "npm install" en nueva-plataforma\frontend.
cd /d "%~dp0"
node ..\..\frontend\node_modules\tailwindcss\lib\cli.js -c tailwind.config.js -i entrada.css -o ..\src\main\resources\plantillas\marca\pdf-tailwind.css --minify
