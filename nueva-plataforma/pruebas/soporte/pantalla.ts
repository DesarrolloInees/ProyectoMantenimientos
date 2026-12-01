import { Locator, Page, TestInfo, expect } from '@playwright/test';
import { esEscritura } from './inventario';

export interface Registro {
  erroresJs: string[];
  api5xx: string[];
  bloqueadas: string[];
  dialogos: string[];
  consola: string[];
}

/**
 * Vigila una pestaña mientras se usa: errores de JavaScript sin capturar, respuestas 5xx de la API, diálogos nativos y,
 * en modo de solo lectura, cualquier petición que escribiría datos (se bloquea y se anota).
 */
export async function vigilar(page: Page, { soloLectura = true, aceptarDialogos = false } = {}): Promise<Registro> {
  const r: Registro = { erroresJs: [], api5xx: [], bloqueadas: [], dialogos: [], consola: [] };
  page.on('pageerror', (e) => r.erroresJs.push(String(e.message || e).slice(0, 300)));
  page.on('console', (m) => {
    if (m.type() === 'error') r.consola.push(m.text().slice(0, 200));
  });
  page.on('response', (res) => {
    if (res.url().includes('/api/') && res.status() >= 500) r.api5xx.push(`${res.status()} ${res.request().method()} ${new URL(res.url()).pathname}${new URL(res.url()).search}`);
  });
  page.on('dialog', async (d) => {
    r.dialogos.push(`${d.type()}: ${d.message().slice(0, 160)}`);
    if (aceptarDialogos) await d.accept().catch(() => {});
    else await d.dismiss().catch(() => {});
  });
  if (soloLectura) {
    await page.route('**/api/**', async (route) => {
      const req = route.request();
      const u = new URL(req.url());
      const pagina = u.pathname.replace(/^\/api\//, '').split('/')[0];
      if (pagina !== 'sesion' && esEscritura(req.method(), pagina, u.searchParams.get('accion'))) {
        r.bloqueadas.push(`${req.method()} ${u.pathname}${u.search}`);
        return route.fulfill({ status: 200, json: { status: 'error', success: false, message: 'Bloqueado por la prueba de solo lectura' } });
      }
      return route.continue();
    });
  }
  return r;
}

/** Espera a que la pantalla termine de cargar sus datos (sin colgarse si hay sondeos periódicos). */
export async function esperarCarga(page: Page) {
  await page.waitForLoadState('domcontentloaded');
  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});
  await page.waitForTimeout(400);
}

const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2705}\u{274C}]/u;

/**
 * Revisiones que debe pasar toda pantalla:
 *  - sin errores de JavaScript ni respuestas 5xx;
 *  - no quedó en blanco (el contenido tiene texto);
 *  - todos los íconos de Font Awesome quedaron traducidos a Lucide;
 *  - sin desborde lateral en el ancho de la prueba;
 *  - sin emoji como íconos.
 * Usa expect.soft para listar todos los problemas de la pantalla a la vez.
 */
export async function revisarPantalla(page: Page, r: Registro, info: TestInfo, { contenedor = '.o-main, .m-main' } = {}) {
  await esperarCarga(page);
  const datos = await page.evaluate(
    ({ contenedor }) => {
      const main = document.querySelector(contenedor) as HTMLElement | null;
      const sinTraducir = Array.from(document.querySelectorAll('i[class*="fa-"]:not([data-ico])'))
        .filter((i) => (i as HTMLElement).offsetParent !== null)
        .map((i) => i.className)
        .slice(0, 8);
      return {
        url: location.pathname,
        texto: (main?.innerText || document.body.innerText || '').trim().length,
        desborde: document.documentElement.scrollWidth - window.innerWidth,
        sinTraducir,
        // Emoji solo en la interfaz: el texto que escriben los usuarios (celdas, campos) puede traerlos con razón.
        interfaz: (() => {
          const partes: string[] = [];
          const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          for (let n = w.nextNode(); n; n = w.nextNode()) {
            const el = n.parentElement;
            if (el && !el.closest('td, textarea, input, [contenteditable], .swal2-container')) partes.push(n.textContent || '');
          }
          return partes.join(' ');
        })()
      };
    },
    { contenedor }
  );
  expect.soft(r.erroresJs, 'errores de JavaScript').toEqual([]);
  expect.soft(r.api5xx, 'respuestas 5xx de la API').toEqual([]);
  expect.soft(datos.texto, 'la pantalla tiene contenido').toBeGreaterThan(20);
  expect.soft(datos.sinTraducir, 'íconos de Font Awesome sin traducir a Lucide').toEqual([]);
  expect.soft(datos.desborde, `desborde lateral en ${page.viewportSize()?.width} px`).toBeLessThanOrEqual(1);
  expect.soft(datos.interfaz.match(EMOJI)?.[0] ?? null, 'emoji en la interfaz').toBeNull();
  if (r.bloqueadas.length) info.annotations.push({ type: 'escritura al abrir (bloqueada)', description: r.bloqueadas.join(' | ') });
  if (r.dialogos.length) info.annotations.push({ type: 'diálogo', description: r.dialogos.join(' | ') });
  if (r.consola.length) info.annotations.push({ type: 'consola', description: [...new Set(r.consola)].slice(0, 5).join(' | ') });
  return datos;
}

/**
 * El título de la pantalla (banda de oficina o barra del motorizado) no está vacío. Si la pantalla lo cambia a
 * propósito (p. ej. «Mi Inventario» para el técnico), queda anotado en vez de fallar.
 */
export async function titulo(loc: Locator, esperado: string, info: TestInfo) {
  await expect(loc).toBeVisible();
  await expect(loc).not.toHaveText('');
  const real = (await loc.innerText()).trim();
  if (esperado && real !== esperado) info.annotations.push({ type: 'título propio de la pantalla', description: `ruta: «${esperado}» · pantalla: «${real}»` });
}
