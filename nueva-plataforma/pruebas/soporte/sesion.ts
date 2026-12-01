import { APIRequestContext, request } from '@playwright/test';
import { ENTORNO } from './entorno';

/** Inicia sesión por la API, igual que el formulario de ingreso (multipart como FormData). */
export async function iniciarSesion(ctx: APIRequestContext, usuario: string, clave: string) {
  const r = await ctx.post('/api/login?accion=procesarLogin', {
    multipart: { MM_Login: 'form1', usuario, password: clave }
  });
  const cuerpo = await r.json().catch(() => ({}));
  return { estado: r.status(), cuerpo };
}

/**
 * Contexto de API con la sesión de un usuario ya iniciada. Empieza SIN cookies: dentro de una prueba, el contexto
 * heredaría la sesión guardada del archivo (test.use) y el ingreso respondería «ya hay sesión» con otro usuario.
 */
export async function contextoCon(usuario: string, clave: string) {
  const ctx = await request.newContext({ baseURL: ENTORNO.baseUrl, storageState: { cookies: [], origins: [] } });
  const r = await iniciarSesion(ctx, usuario, clave);
  if (r.cuerpo?.status !== 'success') throw new Error(`No se pudo iniciar sesión como ${usuario}: ${JSON.stringify(r.cuerpo)}`);
  const s = await (await ctx.get('/api/sesion')).json();
  if (!s.logueado || !String(s.usuario_name || '').length) throw new Error(`La sesión de ${usuario} no quedó abierta`);
  return ctx;
}

/** URL de un endpoint con su acción y parámetros. */
export function urlApi(url: string, accion: string | null, params: Record<string, string | number> = {}) {
  const q = new URLSearchParams();
  if (accion) q.set('accion', accion);
  for (const [k, v] of Object.entries(params)) q.set(k, String(v));
  const s = q.toString();
  return s ? `${url}?${s}` : url;
}
