import { expect, test } from '@playwright/test';
import { fila } from '../soporte/db';
import { ENTORNO } from '../soporte/entorno';
import { sesionDe } from '../soporte/roles';

/**
 * FLU-USU · Ciclo de vida de un usuario por la interfaz:
 * el administrador lo crea → el usuario entra por primera vez y la plataforma le exige cambiar la contraseña → entra con
 * la nueva → el administrador lo elimina y ya no puede entrar. Escritura: solo con PRUEBAS_ESCRITURA=1.
 */

test.skip(!ENTORNO.escritura, 'Prueba de escritura: corre con PRUEBAS_ESCRITURA=1 (la base se respalda y se restaura).');
test.describe.configure({ mode: 'serial' });

const SUFIJO = String(Date.now()).slice(-6);
const NUEVO = { usuario: `zz_qa_ui${SUFIJO}`, nombre: `ZZ QA Usuario UI ${SUFIJO}`, clave: 'QaInicial2026!', claveNueva: 'QaNueva2026!' };

test.describe('FLU-USU', () => {
  test('FLU-USU-01 el administrador crea un usuario desde el formulario', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: sesionDe('admin') });
    const page = await ctx.newPage();
    await page.goto('/usuarioCrear');
    await page.locator('input[name="nombre"]').fill(NUEVO.nombre);
    await page.locator('input[name="cedula"]').fill('99' + SUFIJO + '11');
    await page.locator('input[name="cargo"]').fill('Analista QA');
    await page.locator('input[name="celular"]').fill('3000000000');
    await page.locator('input[name="email"]').fill(`${NUEVO.usuario}@prueba.invalid`);
    await page.locator('input[name="usuario"]').fill(NUEVO.usuario);
    await page.locator('input[name="pass"]').fill(NUEVO.clave);
    await page.locator('select[name="nivel_acceso"]').selectOption({ label: 'Supervisor Motorizados' });
    await page.getByRole('button', { name: 'Guardar Usuario' }).click();
    await expect(page).toHaveURL(/\/usuarioVer/);
    const u = await fila<any>('SELECT nivel_acceso, forzar_cambio_pwd, estado FROM usuarios WHERE usuario = ?', [NUEVO.usuario]);
    expect(u, 'el usuario quedó en la base').toBeTruthy();
    expect(Number(u.nivel_acceso)).toBe(5);
    await ctx.close();
  });

  test('FLU-USU-02 en su primer ingreso debe cambiar la contraseña y luego entra con la nueva', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Usuario').fill(NUEVO.usuario);
    await page.locator('#password').fill(NUEVO.clave);
    await page.getByRole('button', { name: 'Ingresar' }).click();
    await expect(page).toHaveURL(/\/cambiarPassword/);
    await page.locator('#nueva_password').fill(NUEVO.claveNueva);
    await page.locator('#confirmar_password').fill(NUEVO.claveNueva);
    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(/\/(login|inicio)/);
    if (page.url().includes('/login')) {
      await page.getByLabel('Usuario').fill(NUEVO.usuario);
      await page.locator('#password').fill(NUEVO.claveNueva);
      await page.getByRole('button', { name: 'Ingresar' }).click();
    }
    await expect(page).toHaveURL(/\/inicio/);
    const u = await fila<any>('SELECT forzar_cambio_pwd FROM usuarios WHERE usuario = ?', [NUEVO.usuario]);
    expect(Number(u.forzar_cambio_pwd)).toBe(0);
  });

  test('FLU-USU-03 el administrador lo elimina y ya no puede entrar', async ({ browser, request }) => {
    const ctx = await browser.newContext({ storageState: sesionDe('admin') });
    const page = await ctx.newPage();
    await page.goto('/usuarioVer');
    await page.getByPlaceholder('Buscar en la tabla').fill(NUEVO.usuario.slice(0, 12));
    const filaUsuario = page.getByRole('row').filter({ hasText: NUEVO.nombre });
    await expect(filaUsuario).toBeVisible();
    await filaUsuario.getByTitle('Eliminar').click();
    await page.getByRole('button', { name: 'Sí, eliminar' }).click();
    await expect(filaUsuario).toBeHidden();
    await ctx.close();

    const r = await request.post('/api/login?accion=procesarLogin', { multipart: { MM_Login: 'form1', usuario: NUEVO.usuario, password: NUEVO.claveNueva } });
    expect((await r.json()).status).not.toBe('success');
  });
});
