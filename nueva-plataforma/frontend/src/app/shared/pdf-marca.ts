import { pdfMake } from './pdfmake';

/**
 * Línea gráfica inees.com.co para los PDF que se arman en el navegador con pdfmake (los del backend usan
 * core/PdfMarca.java con el mismo diseño): banda azul noche con el logo y las tres franjas del corte de la nube,
 * letra Archivo (instancias estáticas en public/marca/fuentes, licencia OFL), tablas con encabezado azul noche y
 * pie con el número de página. Solo cambia la presentación: cada reporte sigue mostrando los mismos datos.
 */

export const COLOR = {
  noche: '#072942',
  nube: '#0b5591',
  verdeAuto: '#4ba844',
  tinte: '#e8f0f7',
  tinta: '#0f1f2c',
  mut: '#5c6976',
  linea: '#e0e6ec',
  cebra: '#f7f9fb',
  sobreAzul: '#c3d3e1'
} as const;

/** Alto de la banda de la primera página, en puntos. */
const BANDA = 92;

let listo: Promise<any> | null = null;

async function base64(url: string): Promise<string> {
  const buf = await (await fetch(url)).arrayBuffer();
  let bin = '';
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** pdfmake con la letra Archivo registrada y el logo para fondo azul. */
async function preparar(): Promise<{ pm: any; logo: string }> {
  listo ??= (async () => {
    const pm = await pdfMake();
    const [regular, semibold, logo] = await Promise.all([
      base64('marca/fuentes/Archivo-Regular.ttf'),
      base64('marca/fuentes/Archivo-SemiBold.ttf'),
      fetch('marca/inees-logo-sobre-azul.svg').then((r) => r.text())
    ]);
    pm.addVirtualFileSystem({ 'Archivo-Regular.ttf': regular, 'Archivo-SemiBold.ttf': semibold });
    pm.addFonts({
      Archivo: { normal: 'Archivo-Regular.ttf', bold: 'Archivo-SemiBold.ttf', italics: 'Archivo-Regular.ttf', bolditalics: 'Archivo-SemiBold.ttf' }
    });
    return { pm, logo };
  })();
  return listo;
}

/** Tabla de la marca: líneas horizontales finas, filas en cebra y relleno cómodo. */
export const tablaMarca = {
  hLineWidth: (i: number, node: any) => (i === 0 || i === node.table.body.length ? 0 : 0.6),
  vLineWidth: () => 0,
  hLineColor: () => COLOR.linea,
  fillColor: (fila: number) => (fila > 0 && fila % 2 === 0 ? COLOR.cebra : null),
  paddingLeft: () => 6,
  paddingRight: () => 6,
  paddingTop: () => 4.5,
  paddingBottom: () => 4.5
};

/** Encabezado de columna (azul noche, texto blanco). */
export const estiloTh = { fillColor: COLOR.noche, color: 'white', bold: true, fontSize: 8.5 };

/** Título de sección con las tres franjas en pequeño delante. */
export function tituloSeccion(texto: string): any {
  const f = (x: number, color: string, opacidad = 1) => ({
    type: 'polyline', closePath: true, color, fillOpacity: opacidad, lineWidth: 0,
    points: [{ x: x + 4, y: 0 }, { x: x + 7.5, y: 0 }, { x: x + 3.5, y: 10 }, { x, y: 10 }]
  });
  return {
    columns: [
      { width: 22, canvas: [f(0, COLOR.verdeAuto), f(5.5, COLOR.nube), f(11, COLOR.nube, 0.45)], margin: [0, 2, 0, 0] },
      { text: texto, fontSize: 12, bold: true, color: COLOR.noche }
    ],
    margin: [0, 6, 0, 8],
    // documentoMarca() pasa a la página siguiente un título que quedaría solo al final de una página
    headlineLevel: 1
  };
}

/**
 * Documento con la línea gráfica: banda en la primera página, letra, pie con página y márgenes.
 * `contenido` es el `content` del reporte (los mismos datos de siempre).
 */
export async function documentoMarca(titulo: string, contenido: any[], opciones: { orientacion?: 'portrait' | 'landscape' } = {}) {
  const { pm, logo } = await preparar();
  const margen = 34;
  const doc = {
    pageSize: 'A4',
    pageOrientation: opciones.orientacion ?? 'portrait',
    pageMargins: [margen, 40, margen, 44],
    info: { title: titulo, author: 'INEES S.A.S.' },
    // un título de sección (headlineLevel 1) cuya tabla ya no empieza en esta página pasa a la siguiente;
    // sus propias franjas y su texto también cuentan como «siguientes», por eso se busca la tabla
    // (pdfmake 0.3 pasa un objeto con getFollowingNodesOnPage())
    pageBreakBefore: (nodo: any, contexto: any) =>
      nodo.headlineLevel === 1 && !contexto.getFollowingNodesOnPage().some((n: any) => n.table),
    defaultStyle: { font: 'Archivo', fontSize: 9, color: COLOR.tinta },
    background: (pagina: number, tam: { width: number; height: number }) => {
      if (pagina !== 1) return null;
      const franja = (i: number, color: string, opacidad = 1) => {
        const x = tam.width - 64 + i * 15;
        return { type: 'polyline', closePath: true, color, fillOpacity: opacidad, lineWidth: 0,
          points: [{ x, y: 0 }, { x: x + 10, y: 0 }, { x: x + 10 - 58, y: BANDA }, { x: x - 58, y: BANDA }] };
      };
      return {
        canvas: [
          { type: 'rect', x: 0, y: 0, w: tam.width, h: BANDA, color: COLOR.noche },
          franja(0, COLOR.verdeAuto), franja(1, COLOR.nube), franja(2, COLOR.nube, 0.45)
        ]
      };
    },
    footer: (actual: number, total: number) => ({
      text: `Página ${actual} de ${total}`, alignment: 'right', fontSize: 7.5, bold: true, color: COLOR.mut, margin: [0, 16, margen, 0]
    }),
    content: [
      { svg: logo, width: 84, absolutePosition: { x: margen, y: 18 } },
      { text: titulo, fontSize: 18, bold: true, color: 'white', absolutePosition: { x: margen, y: 50 } },
      { text: '', margin: [0, BANDA - 40 + 10, 0, 0] },
      ...contenido
    ]
  };
  return pm.createPdf(doc);
}
