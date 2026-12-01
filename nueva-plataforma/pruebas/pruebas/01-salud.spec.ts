import { expect, request, test } from '@playwright/test';
import { ENTORNO } from '../soporte/entorno';
import { permisos } from '../soporte/inventario';
import { ROLES, Rol } from '../soporte/roles';
import { iniciarSesion } from '../soporte/sesion';

/** SAL: la plataforma responde, sirve el frontend y protege la API. Sin sesión salvo donde se indica. */

test.describe('SAL · Salud de la plataforma', () => {
  test('SAL-01 el frontend se sirve en la raíz y en rutas profundas (SPA)', async ({ request }) => {
    for (const ruta of ['/', '/login', '/inicio', '/ordenVer', '/tecnicoReporte?orden=1']) {
      const r = await request.get(ruta);
      expect.soft(r.status(), ruta).toBe(200);
      expect.soft(await r.text(), ruta).toContain('<app-root');
    }
  });

  test('SAL-02 los archivos de marca se sirven', async ({ request }) => {
    for (const a of ['/marca/inees-logo-sobre-azul.svg', '/marca/inees-logo.svg', '/marca/favicon.svg', '/marca/favicon-256.png']) {
      const r = await request.get(a);
      expect.soft(r.status(), a).toBe(200);
    }
  });

  test('SAL-03 sin sesión, /api/sesion informa que no hay usuario', async ({ request }) => {
    const s = await (await request.get('/api/sesion')).json();
    expect(s.logueado).toBe(false);
    expect(s.permisos).toEqual([]);
  });

  test('SAL-04 sin sesión, la API protegida responde 401 con redirección al ingreso', async ({ request }) => {
    for (const p of ['inicio', 'ordenVer', 'usuarioVer', 'reporteEjecutivo', 'tecnicoProgramacion', 'turnoReportes']) {
      const r = await request.get(`/api/${p}?accion=index`);
      expect.soft(r.status(), p).toBe(401);
      expect.soft((await r.json()).redirect, p).toBe('login');
    }
  });

  test('SAL-05 una clave incorrecta no abre sesión', async () => {
    const ctx = await request.newContext({ baseURL: ENTORNO.baseUrl, storageState: { cookies: [], origins: [] } });
    const r = await iniciarSesion(ctx, ROLES.admin.usuario, 'clave-equivocada-123');
    expect(r.cuerpo.status).not.toBe('success');
    expect((await (await ctx.get('/api/sesion')).json()).logueado).toBe(false);
    await ctx.dispose();
  });

  test('SAL-06 un usuario inexistente no abre sesión', async () => {
    const ctx = await request.newContext({ baseURL: ENTORNO.baseUrl, storageState: { cookies: [], origins: [] } });
    const r = await iniciarSesion(ctx, 'zz_qa_no_existe', 'cualquier-clave');
    expect(r.cuerpo.status).not.toBe('success');
    await ctx.dispose();
  });

  for (const rol of Object.keys(ROLES) as Rol[]) {
    test(`SAL-07 ingreso por API y permisos de la sesión · ${rol}`, async () => {
      const ctx = await request.newContext({ baseURL: ENTORNO.baseUrl, storageState: { cookies: [], origins: [] } });
      const r = await iniciarSesion(ctx, ROLES[rol].usuario, ENTORNO.qaClave);
      expect(r.cuerpo.status, JSON.stringify(r.cuerpo)).toBe('success');
      const s = await (await ctx.get('/api/sesion')).json();
      expect(s.logueado).toBe(true);
      expect(Number(s.nivel_acceso)).toBe(ROLES[rol].nivel);
      const esperados = permisos(ROLES[rol].nivel).map((x) => x.toLowerCase()).sort();
      expect([...new Set<string>(s.permisos.map((x: string) => x.toLowerCase()))].sort()).toEqual([...new Set(esperados)].sort());
      await ctx.dispose();
    });
  }

  test('SAL-08 cerrar sesión invalida la sesión', async () => {
    const ctx = await request.newContext({ baseURL: ENTORNO.baseUrl, storageState: { cookies: [], origins: [] } });
    await iniciarSesion(ctx, ROLES.admin.usuario, ENTORNO.qaClave);
    expect((await ctx.get('/api/inicio?accion=index')).status()).toBe(200);
    await ctx.post('/api/logout');
    expect((await ctx.get('/api/inicio?accion=index')).status()).toBe(401);
    await ctx.dispose();
  });

  test('SAL-09 con sesión, /api/login responde que ya hay sesión (no la reemplaza)', async () => {
    const ctx = await request.newContext({ baseURL: ENTORNO.baseUrl, storageState: { cookies: [], origins: [] } });
    await iniciarSesion(ctx, ROLES.supervisor.usuario, ENTORNO.qaClave);
    const r = await (await ctx.post('/api/login?accion=procesarLogin', { multipart: { usuario: ROLES.admin.usuario, password: ENTORNO.qaClave } })).json();
    expect(r.redirect).toBe('inicio');
    expect(Number((await (await ctx.get('/api/sesion')).json()).nivel_acceso)).toBe(ROLES.supervisor.nivel);
    await ctx.dispose();
  });
});
