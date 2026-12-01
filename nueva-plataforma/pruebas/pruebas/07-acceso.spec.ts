import { expect, test } from '@playwright/test';
import { ENTORNO } from '../soporte/entorno';
import { ROLES, USUARIO_FORZADO, sesionDe } from '../soporte/roles';

/** ACC · Ingreso, cierre de sesión y recuperación de contraseña por la interfaz (sin sesión guardada). */

test.describe('ACC · Ingreso', () => {
  test('ACC-01 la pantalla de ingreso muestra la marca y el formulario', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByText('INEES Técnicos').first()).toBeVisible();
    await expect(page.getByLabel('Usuario')).toBeVisible();
    await expect(page.locator('#password')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ingresar' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Olvidaste tu contraseña/ })).toBeVisible();
  });

  test('ACC-02 sin datos, avisa en cada campo y no envía', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Ingresar' }).click();
    await expect(page.locator('#usuario-error')).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test('ACC-03 con clave incorrecta, muestra el error y sigue en el ingreso', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Usuario').fill(ROLES.admin.usuario);
    await page.locator('#password').fill('clave-equivocada-123');
    await page.getByRole('button', { name: 'Ingresar' }).click();
    await expect(page.locator('.m-error')).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test('ACC-04 «Mostrar» deja ver la contraseña', async ({ page }) => {
    await page.goto('/login');
    await page.locator('#password').fill('abc123');
    await expect(page.locator('#password')).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: /Mostrar/ }).click();
    await expect(page.locator('#password')).toHaveAttribute('type', 'text');
  });

  test('ACC-05 con datos correctos entra al inicio; luego cierra sesión desde el menú de cuenta', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Usuario').fill(ROLES.admin.usuario);
    await page.locator('#password').fill(ENTORNO.qaClave);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/inicio/);
    await expect(page.locator('.m-saludo')).toHaveText(/^Hola, /);
    await page.locator('.o-usuario-boton').click();
    await page.locator('.o-desplegable-usuario').getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page).toHaveURL(/\/login/);
    const s = await (await page.request.get('/api/sesion')).json();
    expect(s.logueado).toBe(false);
  });

  test('ACC-06 el técnico entra a su pantalla Hoy', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/login');
    await page.getByLabel('Usuario').fill(ROLES.tecnico.usuario);
    await page.locator('#password').fill(ENTORNO.qaClave);
    await page.getByRole('button', { name: 'Ingresar' }).click();
    await expect(page).toHaveURL(/\/inicio/);
    // Panel de jornada: «Marca tu entrada» antes de marcar, «Entrada del día» después.
    await expect(page.locator('#m-jornada-titulo').or(page.getByLabel('Entrada del día'))).toBeVisible();
  });

  test('ACC-07 un usuario con cambio obligatorio va a «Cambiar contraseña»', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Usuario').fill(USUARIO_FORZADO.usuario);
    await page.locator('#password').fill(ENTORNO.qaClave);
    await page.getByRole('button', { name: 'Ingresar' }).click();
    await expect(page).toHaveURL(/\/cambiarPassword/);
  });

  test('ACC-08 sin sesión, una ruta interna lleva al ingreso', async ({ page }) => {
    await page.goto('/usuarioVer');
    await expect(page).toHaveURL(/\/login/);
  });
});

test.describe('ACC · Con sesión', () => {
  test.use({ storageState: sesionDe('supervisor') });
  test('ACC-09 con sesión abierta, /login lleva al inicio', async ({ page }) => {
    await page.goto('/login');
    await expect(page).toHaveURL(/\/inicio/);
  });
});

test.describe('ACC · Recuperación de contraseña', () => {
  test('ACC-10 desde el ingreso se llega a «solicitar código»', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('link', { name: /Olvidaste tu contraseña/ }).click();
    await expect(page).toHaveURL(/\/solicitarCodigo/);
    await expect(page.locator('input[type="email"], input[name="email"], input#email').first()).toBeVisible();
  });

  test('ACC-11 un correo no registrado recibe la misma respuesta que uno registrado (no revela quién existe)', async ({ page }) => {
    await page.goto('/solicitarCodigo');
    const correo = page.locator('input[type="email"], input[name="email"], input#email').first();
    await correo.fill('zz.qa.nadie@prueba.invalid');
    await correo.press('Enter');
    await expect(page.getByRole('heading', { name: 'Revisa tu correo' })).toBeVisible();
    await expect(page.getByText(/Si tu correo está registrado/)).toBeVisible();
  });
});
