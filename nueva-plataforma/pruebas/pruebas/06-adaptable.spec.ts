import { expect, test } from '@playwright/test';
import { esperarCarga, vigilar } from '../soporte/pantalla';
import { sesionDe } from '../soporte/roles';

/**
 * ADA · Adaptación a tamaños de pantalla y navegación:
 *  - sin desborde lateral en celular, tableta y escritorio en las pantallas más usadas;
 *  - barra con grupos y desplegables en escritorio (≥ 1280 px), menú lateral por debajo;
 *  - el motorizado en celular vertical y acostado.
 */

const ANCHOS = [360, 390, 768, 1024, 1280, 1440];
const PANTALLAS_OFICINA = ['inicio', 'ordenVer', 'usuarioVer', 'clienteVer', 'reporteEjecutivo', 'horaExtraAdmin', 'parqueaderoAdmin', 'turnoReportes'];

test.describe('ADA · Oficina', () => {
  test.use({ storageState: sesionDe('admin') });

  for (const ancho of ANCHOS) {
    test(`ADA-01 sin desborde lateral a ${ancho} px`, async ({ page }) => {
      await vigilar(page);
      await page.setViewportSize({ width: ancho, height: ancho < 800 ? 844 : 900 });
      const desbordes: string[] = [];
      for (const ruta of PANTALLAS_OFICINA) {
        await page.goto('/' + ruta);
        await esperarCarga(page);
        const d = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        if (d > 1) desbordes.push(`/${ruta}: ${d} px`);
      }
      expect(desbordes).toEqual([]);
    });
  }

  test('ADA-02 escritorio: la barra muestra los grupos y el desplegable navega', async ({ page }) => {
    await page.goto('/inicio');
    const nav = page.getByRole('navigation', { name: 'Principal' });
    await expect(nav).toBeVisible();
    await expect(page.locator('.o-menu-boton')).toBeHidden();
    await nav.getByRole('button', { name: 'Administración' }).click();
    const opcion = nav.getByRole('link', { name: 'Usuarios y accesos' });
    await expect(opcion).toBeVisible();
    await page.keyboard.press('Escape');
    await nav.getByRole('button', { name: 'Administración' }).click();
    await opcion.click();
    await expect(page).toHaveURL(/\/usuarioVer/);
    await expect(page.locator('.o-titulo')).toHaveText('Ver Usuarios');
    await expect(page.locator('.o-grupo.o-activo')).toContainText('Administración');
  });

  test('ADA-03 escritorio: el menú de cuenta muestra el usuario y «Cerrar sesión»', async ({ page }) => {
    await page.goto('/inicio');
    await page.locator('.o-usuario-boton').click();
    await expect(page.locator('.o-desplegable-usuario')).toBeVisible();
    await expect(page.locator('.o-desplegable-usuario').getByRole('button', { name: 'Cerrar sesión' })).toBeVisible();
    await page.mouse.click(5, 300);
    await expect(page.locator('.o-desplegable-usuario')).toBeHidden();
  });

  test('ADA-04 tableta: los grupos pasan al menú lateral con acordeones', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto('/usuarioVer');
    await expect(page.getByRole('navigation', { name: 'Principal' })).toBeHidden();
    await page.locator('.o-menu-boton').click();
    const menu = page.getByRole('dialog');
    await expect(menu).toBeVisible();
    // El grupo de la pantalla actual viene abierto.
    await expect(menu.getByRole('button', { name: 'Administración' })).toHaveAttribute('aria-expanded', 'true');
    await menu.getByRole('button', { name: 'Reportes' }).click();
    await menu.getByRole('link', { name: 'Reporte ejecutivo' }).click();
    await expect(page).toHaveURL(/\/reporteEjecutivo/);
  });

  test('ADA-05 tabla: buscar filtra y el pie resume las filas', async ({ page }) => {
    await page.goto('/usuarioVer');
    await esperarCarga(page);
    const resumen = page.locator('.dt-resumen').first();
    await expect(resumen).toContainText(/\d+–\d+ de \d+/);
    await page.getByPlaceholder('Buscar en la tabla').first().fill('zz_qa_no_hay_nadie_asi');
    await expect(resumen).toHaveText(/Sin registros/);
  });
});

test.describe('ADA · Motorizado', () => {
  test.use({ storageState: sesionDe('tecnico'), isMobile: true, hasTouch: true });

  for (const v of [
    { width: 360, height: 740 },
    { width: 390, height: 844 },
    { width: 740, height: 360 },
    { width: 768, height: 1024 }
  ]) {
    test(`ADA-06 Hoy y menú sin desborde a ${v.width}×${v.height}`, async ({ page }) => {
      await page.setViewportSize(v);
      for (const ruta of ['inicio', 'tecnicoProgramacion', 'parqueaderoCrear', 'horaExtraCrear']) {
        await page.goto('/' + ruta);
        await esperarCarga(page);
        expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), ruta).toBeLessThanOrEqual(1);
      }
      await page.goto('/inicio');
      await page.locator('.m-menu-boton').click();
      await expect(page.getByRole('dialog')).toBeVisible();
    });
  }
});
