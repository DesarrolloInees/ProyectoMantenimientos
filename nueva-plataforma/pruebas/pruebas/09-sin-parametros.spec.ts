import { expect, test } from '@playwright/test';
import { REQUIEREN_PARAMETRO, pantallas, puede } from '../soporte/inventario';
import { esperarCarga, vigilar } from '../soporte/pantalla';
import { ROLES, sesionDe } from '../soporte/roles';

/**
 * SPA · Pantallas que necesitan un id (se abren desde otra pantalla) abiertas directamente, sin él, como pasaría con un
 * enlace guardado o una pestaña recargada: deben avisar y llevar a una pantalla válida de la plataforma, nunca dejar la
 * pestaña en blanco.
 */

const TODAS = pantallas().filter((p) => REQUIEREN_PARAMETRO.has(p.pagina));

/**
 * Hallazgo H-01 (abierto): sin parámetro, estas pantallas muestran el aviso y hacen history.back(); abiertas desde un
 * enlace directo no hay historial y la pestaña queda en blanco. Marcadas como falla esperada: cuando se corrijan, la
 * prueba avisará («pasó inesperadamente») para quitar la marca.
 */
// tecnicoReporte salió de la lista el 01-12-2026: el servicio guiado muestra el aviso con «Volver a Hoy» sin history.back().
const H01 = new Set(['servicioEditar', 'tecnicoReporteEditar']);

for (const rol of ['admin', 'tecnico'] as const) {
  test.describe(`SPA · ${rol}`, () => {
    test.use({ storageState: sesionDe(rol) });
    for (const p of TODAS.filter((x) => puede(ROLES[rol].nivel, x.pagina))) {
      test(`SPA-01 ${rol} · /${p.ruta} sin parámetro lleva a una pantalla válida`, async ({ page }) => {
        test.fail(H01.has(p.pagina), 'Hallazgo H-01: history.back() sin historial deja la pestaña en blanco');
        const r = await vigilar(page, { aceptarDialogos: true });
        await page.goto('/' + p.ruta);
        await esperarCarga(page);
        await page.waitForTimeout(1200);
        expect(page.url(), 'la pestaña no debe quedar en about:blank').not.toBe('about:blank');
        await expect(page.locator('.o-app, .m-app').first(), 'se ve la plataforma (barra y contenido)').toBeVisible();
        expect(r.erroresJs).toEqual([]);
        if (r.dialogos.length) test.info().annotations.push({ type: 'aviso mostrado', description: r.dialogos.join(' | ') });
      });
    }
  });
}
