import { expect, test } from '@playwright/test';
import { REQUIEREN_PARAMETRO, pantallas, puede } from '../soporte/inventario';
import { revisarPantalla, titulo, vigilar } from '../soporte/pantalla';
import { ROLES, sesionDe } from '../soporte/roles';

/**
 * PAN-O · Cada pantalla de oficina que cada rol puede abrir (administrador, supervisor, Prosegur), en escritorio:
 * carga sin errores, sin 5xx, con contenido, con el título correcto en la banda azul, íconos Lucide y sin desborde.
 * Las que el rol no puede abrir llevan a «Esta página no existe o no tiene acceso». Solo lectura: si una pantalla intenta
 * escribir al abrir, la petición se bloquea y queda anotada en el reporte.
 */

const OFICINA = ['admin', 'supervisor', 'prosegur'] as const;
const TODAS = pantallas();

for (const rol of OFICINA) {
  const nivel = ROLES[rol].nivel;
  const permitidas = TODAS.filter((p) => puede(nivel, p.pagina) && !REQUIEREN_PARAMETRO.has(p.pagina));
  const negadas = TODAS.filter((p) => !puede(nivel, p.pagina));

  test.describe(`PAN-O · ${rol}`, () => {
    test.use({ storageState: sesionDe(rol) });

    test(`PAN-O-01 ${rol} · inicio`, async ({ page }, info) => {
      const r = await vigilar(page);
      await page.goto('/inicio');
      await expect(page.locator('.o-barra')).toBeVisible();
      await expect(page.locator('h1.m-saludo')).toHaveText(/^Hola, /);
      await revisarPantalla(page, r, info);
    });

    for (const p of permitidas.filter((x) => x.ruta !== 'inicio')) {
      test(`PAN-O-02 ${rol} · /${p.ruta}`, async ({ page }, info) => {
        const r = await vigilar(page);
        await page.goto('/' + p.ruta);
        await page.waitForLoadState('domcontentloaded');
        await expect(page, 'no debe sacar al ingreso ni a «no encontrado»').not.toHaveURL(/\/(login|error404)/);
        await titulo(page.locator('.o-titulo'), p.titulo, info);
        await revisarPantalla(page, r, info);
      });
    }

    for (const p of negadas.slice(0, 4)) {
      test(`PAN-O-03 ${rol} · sin acceso a /${p.ruta}`, async ({ page }) => {
        await page.goto('/' + p.ruta);
        await expect(page).toHaveURL(/\/error404/);
        await expect(page.getByRole('heading', { name: 'Esta página no existe o no tiene acceso' })).toBeVisible();
      });
    }
  });
}
