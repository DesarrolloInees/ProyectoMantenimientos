import { expect, test } from '@playwright/test';
import * as XLSX from 'xlsx';
import { fila } from '../soporte/db';
import { hoyISO } from '../soporte/entorno';

/**
 * DES · Cada Excel y PDF que entrega la plataforma, con los mismos parámetros que mandan las pantallas:
 *  - el archivo es del tipo correcto (PDF empieza con %PDF; Excel es un .xlsx que se puede abrir y tiene encabezados);
 *  - no viene vacío;
 *  - los datos para Excel que arma el navegador llegan como lista JSON.
 */

const DESDE = '2026-10-01';
const HASTA = hoyISO();
const RANGO = { fecha_inicio: DESDE, fecha_fin: HASTA };

type Caso = { id: string; nombre: string; url: string; accion?: string; params?: Record<string, string | number | string[]>; tipo: 'pdf' | 'xlsx' | 'json' };

const CASOS: Caso[] = [
  { id: 'DES-01', nombre: 'Turnos en Excel', url: '/api/turnoExcel', accion: 'generar', params: RANGO, tipo: 'xlsx' },
  { id: 'DES-02', nombre: 'Turnos en PDF', url: '/api/turnoPdf', accion: 'generar', params: RANGO, tipo: 'pdf' },
  { id: 'DES-03', nombre: 'Horas extra en Excel', url: '/api/horaExtraExcel', accion: 'generar', params: { ...RANGO, id_tecnico: '', id_estado: '' }, tipo: 'xlsx' },
  { id: 'DES-04', nombre: 'Horas extra en PDF', url: '/api/horaExtraGenerar', accion: 'generar', params: { ...RANGO, id_tecnico: '', id_estado: '' }, tipo: 'pdf' },
  { id: 'DES-05', nombre: 'Parqueaderos en Excel', url: '/api/parqueaderoAdmin', accion: 'exportarExcel', params: { ...RANGO, id_tecnico: '' }, tipo: 'xlsx' },
  { id: 'DES-06', nombre: 'Parqueaderos en PDF', url: '/api/parqueaderoAdmin', accion: 'exportarPdf', params: { ...RANGO, id_tecnico: '' }, tipo: 'pdf' },
  { id: 'DES-07', nombre: 'Rendimiento de flota (cronómetro) en Excel', url: '/api/cronometroReportes', accion: 'excel', params: { ...RANGO, meta_total: 300 }, tipo: 'xlsx' },
  { id: 'DES-08', nombre: 'Rendimiento de flota (cronómetro) en PDF', url: '/api/cronometroReportes', accion: 'pdf', params: { ...RANGO, meta_total: 300 }, tipo: 'pdf' },
  { id: 'DES-09', nombre: 'Reporte técnico en PDF', url: '/api/reporteTecnico', accion: 'generarPDF', params: { ...RANGO, id_tecnico: '' }, tipo: 'pdf' },
  {
    id: 'DES-10',
    nombre: 'Reporte ejecutivo en PDF (todas las secciones)',
    url: '/api/generarReporte',
    accion: 'generar',
    params: {
      inicio: DESDE,
      fin: HASTA,
      min_visitas: 2,
      'secciones[]': [
        'portada', 'delegaciones', 'tendencias', 'mantenimiento', 'maquinas', 'estados', 'puntos_atendidos', 'puntos_fallidos', 'repuestos', 'calificaciones',
        'puntos_mas_fallidos', 'novedades', 'novedades_fallidas', 'clientes_novedades', 'tecnicos', 'costos', 'balance'
      ]
    },
    tipo: 'pdf'
  },
  ...['clientes', 'novedades', 'novedades_fallidas', 'puntos'].map(
    (tipo, i): Caso => ({ id: `DES-11.${i + 1}`, nombre: `Reporte ejecutivo en Excel · ${tipo}`, url: '/api/reporteEjecutivo', accion: 'descargarExcel', params: { tipo, ...RANGO }, tipo: 'xlsx' })
  ),
  { id: 'DES-12', nombre: 'Trazabilidad de repuestos en Excel', url: '/api/reporteTrazabilidad', accion: 'descargarExcel', params: RANGO, tipo: 'xlsx' },
  { id: 'DES-13', nombre: 'Datos de «Exportar general»', url: '/api/exportarExcel', accion: 'descargarReporte', tipo: 'json' },
  { id: 'DES-14', nombre: 'Porcentajes de tarifas', url: '/api/reporteTarifas', accion: 'descargarReportePorcentajes', params: RANGO, tipo: 'json' },
  { id: 'DES-16', nombre: 'Reporte de inventario de repuestos en PDF', url: '/api/reporteRepuestos', params: { fecha_desde: DESDE, fecha_hasta: HASTA }, tipo: 'pdf' },
  { id: 'DES-17', nombre: 'Tipos de servicio por día en PDF', url: '/api/reporteTiposDia', accion: 'generarPDF', params: { ...RANGO, id_tecnico: '' }, tipo: 'pdf' }
];

function url(c: Caso) {
  const q = new URLSearchParams();
  if (c.accion) q.set('accion', c.accion);
  for (const [k, v] of Object.entries(c.params || {})) (Array.isArray(v) ? v : [v]).forEach((x) => q.append(k, String(x)));
  return `${c.url}?${q}`;
}

async function validar(cuerpo: Buffer, tipo: Caso['tipo'], encabezado: string) {
  if (tipo === 'pdf') {
    expect(cuerpo.subarray(0, 5).toString(), `debe ser PDF (llegó ${encabezado}): ${cuerpo.subarray(0, 120).toString()}`).toBe('%PDF-');
    expect(cuerpo.length, 'PDF con contenido').toBeGreaterThan(1500);
  } else if (tipo === 'xlsx') {
    expect(cuerpo.subarray(0, 2).toString(), `debe ser .xlsx (llegó ${encabezado}): ${cuerpo.subarray(0, 120).toString()}`).toBe('PK');
    const libro = XLSX.read(cuerpo, { type: 'buffer' });
    expect(libro.SheetNames.length, 'al menos una hoja').toBeGreaterThan(0);
    const filas = XLSX.utils.sheet_to_json<any[]>(libro.Sheets[libro.SheetNames[0]], { header: 1 });
    expect(filas.length, 'la primera hoja tiene al menos el encabezado').toBeGreaterThan(0);
    return `${libro.SheetNames.length} hoja(s), ${filas.length} fila(s) en «${libro.SheetNames[0]}»`;
  } else {
    const j = JSON.parse(cuerpo.toString());
    expect(Array.isArray(j) || typeof j === 'object', 'JSON con datos').toBe(true);
    return Array.isArray(j) ? `${j.length} registro(s)` : 'objeto JSON';
  }
  return `${(cuerpo.length / 1024).toFixed(0)} KB`;
}

test.describe('DES · Descargas', () => {
  for (const c of CASOS) {
    test(`${c.id} ${c.nombre}`, async ({ request }) => {
      test.setTimeout(180_000);
      const r = await request.get(url(c), { timeout: 170_000 });
      expect(r.status(), `respuesta ${r.status()}`).toBe(200);
      const detalle = await validar(await r.body(), c.tipo, r.headers()['content-type'] || '');
      test.info().annotations.push({ type: 'archivo', description: detalle || '' });
    });
  }

  test('DES-15 PDF de un servicio terminado', async ({ request }) => {
    test.setTimeout(180_000);
    const s = await fila<{ id: number }>('SELECT id_ordenes_servicio AS id FROM ordenes_servicio WHERE hora_salida IS NOT NULL ORDER BY id_ordenes_servicio DESC LIMIT 1');
    test.skip(!s, 'No hay servicios terminados en la base');
    const r = await request.get(`/api/pdfServicio?accion=generar&id=${s!.id}`, { timeout: 170_000 });
    expect(r.status()).toBe(200);
    await validar(await r.body(), 'pdf', r.headers()['content-type'] || '');
  });
});
