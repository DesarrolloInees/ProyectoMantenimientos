/**
 * Tailwind para los PDF del backend (plantillas en Java y plantillas/*.html).
 *
 * Usa la MISMA paleta de la marca que el frontend (frontend/tailwind.config.js): cada familia de Tailwind apunta
 * a su equivalente de inees.com.co, así `bg-blue-600` es azul de la nube y `text-rose-700` es el rojo de error.
 * Para los PDF solo cambia: el contenido que se revisa, `orange` (ocre de la paleta de gráficas) y los pesos
 * (los PDF incrustan Archivo completo, 100–900).
 *
 * Compilar: ver LEEME.md (compilar.bat). La salida va a src/main/resources/plantillas/marca/pdf-tailwind.css.
 */
const frontend = require('../../frontend/tailwind.config.js');

const ocre = {
  50: '#fbf4ec',
  100: '#f6e6d3',
  200: '#ebcaa4',
  300: '#dfa970',
  400: '#d38e47',
  500: '#c8782a',
  600: '#a86222',
  700: '#864d1d',
  800: '#6a3d19',
  900: '#553217',
  950: '#2e1a0b'
};

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['../src/main/java/**/*.java', '../src/main/resources/plantillas/*.html'],
  // Clases que las plantillas arman por partes (p. ej. "border-" + color) y que el escáner no ve completas.
  safelist: [{ pattern: /^(bg|text|border)-(emerald|blue|violet|rose|amber|slate)-(50|100|200|500|600|700)$/ }],
  theme: {
    extend: {
      ...frontend.theme.extend,
      colors: { ...frontend.theme.extend.colors, orange: ocre },
      fontWeight: { bold: '650', extrabold: '720', black: '780' },
      fontFamily: {
        sans: ['Archivo', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['Archivo', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
};
