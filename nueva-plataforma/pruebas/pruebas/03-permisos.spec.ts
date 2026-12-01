import { APIRequestContext, expect, request, test } from '@playwright/test';
import { ENTORNO } from '../soporte/entorno';
import { Endpoint, endpoints, esEscritura, paginasActivas, puede } from '../soporte/inventario';
import { ROLES, Rol } from '../soporte/roles';
import { iniciarSesion, urlApi } from '../soporte/sesion';

/**
 * PER · Matriz de permisos: para cada rol y cada página activa de la tabla rutas, la API deja pasar exactamente lo que
 * dicen rol_permisos / rutas (la misma regla de core/Rbac.java) y niega lo demás con 404 «acceso denegado».
 *
 * Cada página se llama con un método y una acción reales suyos (de la referencia de endpoints): si no coinciden, Spring
 * rechaza la petición antes del control de permisos y la prueba no diría nada. Una página permitida solo se llama si su
 * endpoint es de lectura; una negada se puede llamar con cualquiera, porque el control de permisos corta antes del
 * controlador.
 */

const MENSAJE_RBAC = 'Página no encontrada o acceso denegado.';
const NO_COINCIDE = /Request method '\w+' is not supported|Parameter conditions .* not met/;
const PAGINAS = paginasActivas().filter((p) => !/^(logout|login|sesion)$/i.test(p)); // logout cerraría la sesión de la prueba

const porPagina = new Map<string, Endpoint[]>();
for (const e of endpoints()) porPagina.set(e.pagina.toLowerCase(), [...(porPagina.get(e.pagina.toLowerCase()) || []), e]);

/** Generadores de PDF/Excel: pesados y ya cubiertos en 08-descargas; para una página permitida no aportan a la matriz. */
const GENERA_ARCHIVO = /^(generar|generarPDF|pdf|excel|descargar|exportar)/i;

function lectura(pagina: string) {
  return (porPagina.get(pagina.toLowerCase()) || []).find((e) => e.metodo !== 'POST' && !esEscritura('GET', e.pagina, e.accion) && !GENERA_ARCHIVO.test(e.accion ?? ''));
}

function cualquiera(pagina: string) {
  const eps = porPagina.get(pagina.toLowerCase()) || [];
  return eps.find((e) => e.metodo !== 'POST') || eps[0];
}

async function llamar(ctx: APIRequestContext, e: Endpoint) {
  const url = urlApi(`/api/${e.pagina}`, e.accion);
  return e.metodo === 'POST' ? ctx.post(url, { multipart: { zz_qa: '1' }, timeout: 120_000 }) : ctx.get(url, { timeout: 120_000 });
}

for (const rol of Object.keys(ROLES) as Rol[]) {
  const nivel = ROLES[rol].nivel;

  test.describe(`PER · ${rol} (nivel ${nivel})`, () => {
    test.describe.configure({ mode: 'serial' });
    let ctx: APIRequestContext;

    test.beforeAll(async () => {
      ctx = await request.newContext({ baseURL: ENTORNO.baseUrl, storageState: { cookies: [], origins: [] } });
      const r = await iniciarSesion(ctx, ROLES[rol].usuario, ENTORNO.qaClave);
      expect(r.cuerpo.status).toBe('success');
    });
    test.afterAll(async () => ctx?.dispose());

    test(`PER-01 ${rol}: la API deja pasar lo permitido y niega lo demás`, async () => {
      const errores: string[] = [];
      const sinEndpoint: string[] = [];
      let permitidas = 0;
      let negadas = 0;
      for (const pagina of PAGINAS) {
        const permitida = puede(nivel, pagina);
        const e = permitida ? lectura(pagina) : cualquiera(pagina);
        if (!e) {
          sinEndpoint.push(pagina);
          continue;
        }
        const r = await llamar(ctx, e);
        const texto = await r.text();
        if (NO_COINCIDE.test(texto)) continue; // la petición no llegó al control de permisos: no concluyente
        const negada = r.status() === 404 && texto.includes(MENSAJE_RBAC);
        if (r.status() === 401) errores.push(`«${pagina}» respondió 401: la sesión se perdió`);
        else if (permitida && negada) errores.push(`«${pagina}» debería estar permitida y se negó`);
        else if (!permitida && !negada) errores.push(`«${pagina}» debería negarse y respondió ${r.status()}: ${texto.slice(0, 100)}`);
        if (permitida) permitidas++;
        else negadas++;
      }
      test.info().annotations.push({ type: 'cobertura', description: `${permitidas} permitidas y ${negadas} negadas comprobadas` });
      if (sinEndpoint.length) test.info().annotations.push({ type: 'páginas de rutas sin endpoint documentado', description: sinEndpoint.join(', ') });
      expect(errores).toEqual([]);
    });
  });
}
