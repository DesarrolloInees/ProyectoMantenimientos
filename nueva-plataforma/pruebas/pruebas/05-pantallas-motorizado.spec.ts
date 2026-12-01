import { expect, test } from '@playwright/test';
import { REQUIEREN_PARAMETRO, pantallas, puede } from '../soporte/inventario';
import { revisarPantalla, titulo, vigilar } from '../soporte/pantalla';
import { ROLES } from '../soporte/roles';

/**
 * PAN-M · Experiencia del motorizado (nivel 3) en un celular de 390 px con táctil y GPS: la pantalla Hoy, el menú
 * lateral y cada pantalla que el técnico puede abrir. Solo lectura (las escrituras al abrir se bloquean y se anotan).
 */

const NIVEL = ROLES.tecnico.nivel;
const permitidas = pantallas().filter((p) => puede(NIVEL, p.pagina) && p.ruta !== 'inicio' && !REQUIEREN_PARAMETRO.has(p.pagina));

test.describe('PAN-M · Hoy', () => {
  test('PAN-M-01 Hoy muestra saludo, fecha, jornada y servicios del día', async ({ page }, info) => {
    const r = await vigilar(page);
    await page.goto('/inicio');
    await expect(page.locator('.m-barra')).toBeVisible();
    await expect(page.locator('.m-saludo')).toHaveText(/^Hola, /);
    await expect(page.locator('.m-fecha')).not.toBeEmpty();
    // Panel de jornada: «Marca tu entrada» antes de marcar, «Entrada del día» después.
    await expect(page.locator('#m-jornada-titulo').or(page.getByLabel('Entrada del día'))).toBeVisible();
    await revisarPantalla(page, r, info);
  });

  test('PAN-M-02 el menú lateral abre, muestra Registrar y Consultar y se cierra con Escape', async ({ page }) => {
    await page.goto('/inicio');
    await page.locator('.m-menu-boton').click();
    const menu = page.getByRole('dialog');
    await expect(menu).toBeVisible();
    await expect(menu.getByText('Registrar', { exact: true })).toBeVisible();
    await expect(menu.getByText('Consultar', { exact: true })).toBeVisible();
    await expect(menu.getByRole('button', { name: 'Cerrar sesión' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.m-capa').first()).toHaveClass(/m-oculto/);
  });

  test('PAN-M-03 el menú lleva a una pantalla y la barra muestra su título con «volver»', async ({ page }) => {
    await page.goto('/inicio');
    await page.locator('.m-menu-boton').click();
    await page.getByRole('dialog').getByRole('link', { name: 'Mi programación' }).click();
    await expect(page).toHaveURL(/\/tecnicoProgramacion/);
    await expect(page.locator('.m-barra-titulo')).toHaveText('Mi Programación Diaria');
    await page.getByRole('link', { name: 'Volver a Hoy' }).click();
    await expect(page).toHaveURL(/\/inicio/);
  });
});

test.describe('PAN-M · Pantallas del técnico', () => {
  for (const p of permitidas) {
    test(`PAN-M-04 /${p.ruta}`, async ({ page }, info) => {
      const r = await vigilar(page);
      await page.goto('/' + p.ruta);
      await page.waitForLoadState('domcontentloaded');
      await expect(page).not.toHaveURL(/\/(login|error404)/);
      await expect(page.locator('.m-barra')).toBeVisible();
      await titulo(page.locator('.m-barra-titulo'), p.titulo, info);
      await revisarPantalla(page, r, info);
    });
  }

  test('PAN-M-05 el técnico no puede abrir pantallas de oficina', async ({ page }) => {
    for (const ruta of ['usuarioVer', 'reporteEjecutivo', 'costosVer']) {
      await page.goto('/' + ruta);
      await expect(page, ruta).toHaveURL(/\/error404/);
    }
  });
});
