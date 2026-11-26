/**
 * Colores de la marca inees.com.co para lo que se dibuja con código (gráficas, mapas, PDF).
 * Ver DESIGN.md › Gráficas.
 */

/**
 * Paleta categórica en orden fijo: azul de la nube, ocre, azul claro, verde de Automatización, violeta apagado y verde
 * oscuro. Validada sobre blanco (banda de luminosidad, croma, separación para daltonismo entre vecinos, visión normal y
 * contraste ≥ 3:1). Se asigna por orden, nunca por rango; una 7.ª serie va a «Otros».
 */
export const SERIES = ['#0b5591', '#c8782a', '#368aba', '#4ba844', '#6b4f8f', '#1f6b34'] as const;

/** Serie «Otros» o sin categoría. */
export const OTROS = '#c7d0d9';

/** Estados: solo para lo que significa bien, revisar o mal; siempre con texto, nunca el color solo. */
export const ESTADO = { bien: '#2d7f3e', aviso: '#e09a0b', mal: '#c2362b', neutro: '#7d8a97' } as const;

/** Tinta de texto, rejilla y ejes de las gráficas. */
export const TINTA = { texto: '#5c6976', fuerte: '#0f1f2c', rejilla: '#e0e6ec' } as const;

/** Valores por defecto de Chart.js con la letra y las tintas de la marca. */
export function temaGraficas(Chart: any) {
  Chart.defaults.font.family = "'Archivo', system-ui, sans-serif";
  Chart.defaults.color = TINTA.texto;
  Chart.defaults.borderColor = TINTA.rejilla;
  if (Chart.defaults.plugins?.tooltip) {
    Object.assign(Chart.defaults.plugins.tooltip, {
      backgroundColor: '#072942',
      titleColor: '#ffffff',
      bodyColor: '#c3d3e1',
      padding: 10,
      cornerRadius: 8
    });
  }
}
