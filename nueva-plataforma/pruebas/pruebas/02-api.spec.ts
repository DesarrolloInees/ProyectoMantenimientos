import { expect, test } from '@playwright/test';
import { endpoints, esEscritura } from '../soporte/inventario';
import { urlApi } from '../soporte/sesion';

/**
 * API · Todos los endpoints de lectura (GET) de la referencia de endpoints, como administrador y sin parámetros extra:
 *  - nunca un error 5xx (un parámetro que falta debe responder con un mensaje, no con una excepción);
 *  - la página existe en la tabla rutas (si no, el endpoint es inalcanzable para todos);
 *  - si responde JSON, el JSON es válido.
 * Los endpoints que escriben, envían correos o llaman servicios externos no se tocan aquí (ver flujos).
 */

const MENSAJE_RBAC = 'Página no encontrada o acceso denegado.';

/** Endpoints inalcanzables a propósito, con la razón (se listan como omitidos en el reporte). */
const CONOCIDOS: Record<string, string> = {
  '/api/cronometroExcel|generar': 'Tampoco existe en rutas en PHP; la pantalla usa cronometroReportes?accion=excel (ver CronometroController).',
  '/api/cronometroPdf|generar': 'Tampoco existe en rutas en PHP; la pantalla usa cronometroReportes?accion=pdf (ver CronometroController).'
};

const vistos = new Set<string>();
const lista = endpoints().filter((e) => {
  if (e.metodo === 'POST') return false;
  if (esEscritura('GET', e.pagina, e.accion)) return false;
  const clave = `${e.url}|${e.accion ?? ''}`;
  if (vistos.has(clave)) return false;
  vistos.add(clave);
  return true;
});

const porControlador = new Map<string, typeof lista>();
for (const e of lista) porControlador.set(e.controlador, [...(porControlador.get(e.controlador) || []), e]);

for (const [controlador, eps] of porControlador) {
  test.describe(`API · ${controlador}`, () => {
    for (const e of eps) {
      test(`GET ${urlApi(e.url, e.accion)}`, async ({ request }) => {
        test.info().annotations.push({ type: 'método Java', description: e.java });
        const conocido = CONOCIDOS[`${e.url}|${e.accion ?? ''}`];
        test.skip(!!conocido, conocido);
        const r = await request.get(urlApi(e.url, e.accion), { timeout: 60_000 });
        const tipo = r.headers()['content-type'] || '';
        const texto = tipo.includes('json') ? await r.text() : '';
        expect(r.status(), `respuesta ${r.status()}: ${texto.slice(0, 200)}`).toBeLessThan(500);
        if (r.status() === 404 && texto.includes(MENSAJE_RBAC)) {
          throw new Error(`La página «${e.pagina}» no está activa en la tabla rutas: el endpoint es inalcanzable.`);
        }
        if (tipo.includes('json') && texto.trim()) expect(() => JSON.parse(texto), 'JSON válido').not.toThrow();
      });
    }
  });
}
