/**
 * Marca inees.com.co en toda la plataforma (ver DESIGN.md).
 *
 * Las pantallas portadas de PHP usan la paleta por defecto de Tailwind (gray, blue, indigo, green, red…).
 * En vez de reescribir miles de clases, cada familia apunta a su equivalente de la marca:
 *   gray/slate/zinc/neutral/stone → grises fríos de la marca (fondo #F2F5F8, línea #E0E6EC, tinta #0F1F2C)
 *   blue/indigo/sky/cyan/purple/violet → azul de la nube (#0B5591), azul claro (#368ABA) y azul noche (#072942)
 *   green/emerald/teal/lime → verde de la nube (#2D7F3E) y verde de Automatización (#4BA844)
 *   red/rose/pink/fuchsia → rojo de error (#C2362B), solo para errores reales
 *   yellow/amber → ámbar, solo para avisos reales
 */

const gris = {
  50: '#f7f9fb',
  100: '#f2f5f8',
  200: '#e0e6ec',
  300: '#c7d0d9',
  400: '#7d8a97',
  500: '#5c6976',
  600: '#435260',
  700: '#2e3d4a',
  800: '#182a36',
  900: '#0f1f2c',
  950: '#08141d'
};

const azul = {
  50: '#f0f5fa',
  100: '#e8f0f7',
  200: '#cddff0',
  300: '#a3c3e0',
  400: '#5b9acb',
  500: '#368aba',
  600: '#0b5591',
  700: '#08426f',
  800: '#072942',
  900: '#041b2c',
  950: '#03121e'
};

const verde = {
  50: '#f2f8f3',
  100: '#e9f4eb',
  200: '#cbe5d0',
  300: '#9ccfa6',
  400: '#4ba844',
  500: '#3a9142',
  600: '#2d7f3e',
  700: '#236431',
  800: '#1c4f28',
  900: '#153c1f',
  950: '#0b2411'
};

const rojo = {
  50: '#fdf4f3',
  100: '#fbe9e7',
  200: '#f6cfca',
  300: '#eda69d',
  400: '#e07063',
  500: '#d0483b',
  600: '#c2362b',
  700: '#a12a20',
  800: '#8f2219',
  900: '#6e1a13',
  950: '#3f0d09'
};

const ambar = {
  50: '#fffbeb',
  100: '#fef3c7',
  200: '#fde68a',
  300: '#fcd34d',
  400: '#f5b324',
  500: '#e09a0b',
  600: '#b97305',
  700: '#92570a',
  800: '#77450e',
  900: '#633a10',
  950: '#3a1e05'
};

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      colors: {
        gray: gris,
        slate: gris,
        zinc: gris,
        neutral: gris,
        stone: gris,
        blue: azul,
        indigo: azul,
        sky: azul,
        cyan: azul,
        purple: azul,
        violet: azul,
        green: verde,
        emerald: verde,
        teal: verde,
        lime: verde,
        red: rojo,
        rose: rojo,
        pink: rojo,
        fuchsia: rojo,
        yellow: ambar,
        amber: ambar,
        // Nombres de la marca para lo nuevo.
        marca: {
          noche: '#072942',
          'noche-oscuro': '#041b2c',
          nube: '#0b5591',
          'nube-oscuro': '#08426f',
          tinte: '#e8f0f7',
          claro: '#368aba',
          verde: '#2d7f3e',
          'verde-oscuro': '#236431',
          'verde-auto': '#4ba844',
          'verde-tinte': '#e9f4eb',
          tinta: '#0f1f2c',
          'tinta-2': '#435260',
          mut: '#5c6976',
          linea: '#e0e6ec',
          'linea-2': '#c7d0d9',
          fondo: '#f2f5f8',
          'sobre-azul': '#c3d3e1',
          'sobre-azul-2': '#9fb6c9'
        },
        azul: {
          500: '#368aba',
          900: '#072942'
        },
        gris: '#f2f5f8'
      },
      // Los fondos oscuros de las pantallas heredadas (encabezados de tabla, franjas, botones negros) son azul noche:
      // la marca carga el marco. El texto gris oscuro sigue siendo tinta/grafito.
      backgroundColor: {
        gray: { 700: '#0a3a5e', 800: '#072942', 900: '#041b2c' },
        slate: { 700: '#0a3a5e', 800: '#072942', 900: '#041b2c' }
      },
      // Archivo variable (400–700): los títulos de la marca van en 600; «bold» queda en 650 para no engordar.
      fontWeight: {
        bold: '650',
        extrabold: '680',
        black: '700'
      },
      fontFamily: {
        sans: ['Archivo', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif']
      },
      // chip 6 · aviso 8 · botón 10 · panel 12 · hoja 16
      borderRadius: {
        DEFAULT: '6px',
        md: '8px',
        lg: '10px',
        xl: '12px',
        '2xl': '12px',
        '3xl': '16px'
      },
      // Sombras tintadas con azul noche, siempre con desplazamiento y difuminado suave.
      boxShadow: {
        sm: '0 1px 2px rgb(7 41 66 / 0.06)',
        DEFAULT: '0 1px 2px rgb(7 41 66 / 0.06), 0 8px 24px -16px rgb(7 41 66 / 0.28)',
        md: '0 1px 2px rgb(7 41 66 / 0.06), 0 8px 24px -16px rgb(7 41 66 / 0.28)',
        lg: '0 2px 4px rgb(7 41 66 / 0.07), 0 14px 30px -18px rgb(7 41 66 / 0.4)',
        xl: '0 2px 4px rgb(7 41 66 / 0.08), 0 22px 40px -24px rgb(7 41 66 / 0.55)',
        '2xl': '0 4px 8px rgb(7 41 66 / 0.08), 0 28px 56px -28px rgb(7 41 66 / 0.6)'
      }
    }
  },
  plugins: []
};
