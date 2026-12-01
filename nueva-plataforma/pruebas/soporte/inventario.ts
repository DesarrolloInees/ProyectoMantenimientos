import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ENTORNO } from './entorno';

/**
 * Inventario de lo que hay que probar, leído de las fuentes del proyecto (no de una lista escrita a mano):
 *  - endpoints: documentacion/07-endpoints.md (generado desde los controladores, 344 endpoints)
 *  - pantallas: frontend/src/app/app.routes.ts
 *  - permisos por rol: tablas rutas y rol_permisos (misma consulta que core/Rbac.java)
 * Es síncrono porque Playwright arma la lista de pruebas antes de correr la preparación global.
 */

const PLATAFORMA = path.resolve(ENTORNO.raiz, '..');

export interface Endpoint {
  url: string; // /api/pagina
  pagina: string;
  metodo: 'GET' | 'POST' | 'GET/POST';
  accion: string | null;
  java: string;
  controlador: string;
}

export interface Pantalla {
  ruta: string; // sin barra inicial
  pagina: string; // nombre en la tabla rutas
  titulo: string;
}

let cacheEndpoints: Endpoint[] | null = null;

export function endpoints(): Endpoint[] {
  if (cacheEndpoints) return cacheEndpoints;
  const md = fs.readFileSync(path.join(PLATAFORMA, 'documentacion', '07-endpoints.md'), 'utf8');
  const lista: Endpoint[] = [];
  let controlador = '';
  for (const linea of md.split(/\r?\n/)) {
    const c = linea.match(/^###\s+(\S+)/);
    if (c) controlador = c[1];
    const m = linea.match(/^\|\s*`(\/api\/[^`]+)`\s*\|\s*(GET\/POST|GET|POST)\s*\|\s*([^|]+?)\s*\|\s*`([^`]+)`\s*\|/);
    if (!m) continue;
    const accion = m[3].replace(/`/g, '').trim();
    lista.push({
      url: m[1],
      pagina: m[1].replace(/^\/api\//, '').split('/')[0],
      metodo: m[2] as Endpoint['metodo'],
      accion: accion === '—' || accion === '-' ? null : accion,
      java: m[4],
      controlador
    });
  }
  cacheEndpoints = lista;
  return lista;
}

/** Acciones que solo leen (ganan sobre ACCION_ESCRIBE: «ajaxVerificarModificacion» es lectura). */
const ACCION_LEE = /^(index|ver|obtener|listar|cargar|buscar|consultar|filtrar|datos|verificar|calcular|validar|detalle|get|ajax(Listar|Obtener|Cargar|Buscar|Verificar|Consultar|Datos|Get|Filtrar|Detalle))/i;

/** Acciones que escriben, envían o cierran sesión. */
const ACCION_ESCRIBE =
  /(guardar|eliminar|borrar|insert|actualiz|update|enviar|marcar|anular|aprob|rechaz|import|procesar|subir|cambiar|reset|confirm|registrar|asignar|limpiar|rotar|finaliz|iniciar|notific|telegram|correo|desactivar|activar|restaurar|devolver|recibir|ajustar|masiv|vincular|crear|editar|cancelar|solicitar|generarYEnviar|ejecutar|mejorar|zip)/i;

/**
 * ¿La petición escribe datos, envía algo o cierra la sesión? En las pruebas de solo lectura nunca se hacen: la API no las
 * llama y el navegador de prueba las bloquea y las reporta si una pantalla las intenta al abrir.
 */
export function esEscritura(metodo: string, pagina: string, accion: string | null) {
  if (pagina === 'logout' || pagina === 'login') return true;
  if (accion && ACCION_LEE.test(accion)) return false;
  if (accion && ACCION_ESCRIBE.test(accion)) return true;
  // Catálogos: POST a xCrear / xEditar / xEliminar sin acción.
  if (metodo !== 'GET' && /(Crear|Editar|Eliminar)$/i.test(pagina)) return true;
  if (/Eliminar$/i.test(pagina)) return true;
  return false;
}

/**
 * Pantallas que solo tienen sentido con un id o parámetro (se abren desde otra pantalla). Abiertas directamente, sin
 * parámetro, deben llevar a un lugar válido; eso lo prueba 09-sin-parametros. El recorrido general las omite.
 */
export const REQUIEREN_PARAMETRO = new Set([
  'servicioEditar',
  'tecnicoReporte',
  'tecnicoReporteEditar',
  'costosEditar',
  'costosAdministrativosEditar',
  'transporteEditar',
  'diasFestivosEditar',
  'controlRemisionEditar',
  'inventarioTecnicoEditar'
]);

/** Rutas del frontend que no son pantallas sino descargas (redirigen a un PDF): se prueban en 08-descargas. */
export const SON_DESCARGA = new Set(['reporteRepuestos']);

export function pantallas(): Pantalla[] {
  const ts = fs.readFileSync(path.join(PLATAFORMA, 'frontend', 'src', 'app', 'app.routes.ts'), 'utf8');
  const lista: Pantalla[] = [];
  for (const m of ts.matchAll(/pag\(\s*'([^']+)'\s*,\s*'([^']*)'/g)) {
    const ruta = m[1];
    if (ruta.includes(':')) continue; // las de edición necesitan un id: se prueban en los flujos
    if (SON_DESCARGA.has(ruta)) continue;
    lista.push({ ruta, pagina: ruta.split('/')[0], titulo: m[2] });
  }
  const cats = ts.match(/const CATALOGOS = \[([^\]]+)\]/);
  for (const c of cats ? cats[1].match(/'([^']+)'/g)!.map((x) => x.slice(1, -1)) : []) {
    lista.push({ ruta: c + 'Ver', pagina: c + 'Ver', titulo: '' });
    lista.push({ ruta: c + 'Crear', pagina: c + 'Crear', titulo: '' });
  }
  return lista;
}

function consultar(sql: string): string[][] {
  const exe = path.join(ENTORNO.mariadbBin || '', process.platform === 'win32' ? 'mariadb.exe' : 'mariadb');
  const d = ENTORNO.db;
  const args = [`-h${d.host}`, `-P${d.port}`, `-u${d.user}`, '-N', '-B', d.database, '-e', sql];
  if (d.password) args.splice(3, 0, `-p${d.password}`);
  const salida = execFileSync(exe, args, { encoding: 'utf8' });
  return salida
    .split(/\r?\n/)
    .filter(Boolean)
    .map((l) => l.split('\t'));
}

const cachePermisos = new Map<number, string[]>();

/** Páginas que el rol puede abrir (la misma lógica de Rbac.rutasPermitidas). */
export function permisos(nivel: number): string[] {
  if (cachePermisos.has(nivel)) return cachePermisos.get(nivel)!;
  const filas =
    nivel === 1
      ? consultar("SELECT nombre_ruta FROM rutas WHERE estado = 'activo'")
      : consultar(
          `SELECT r.nombre_ruta FROM rol_permisos rp JOIN rutas r ON r.id_ruta = rp.ruta_id WHERE rp.rol_id = ${Number(nivel)} AND r.estado = 'activo'`
        );
  const lista = filas.map((f) => f[0]);
  if (nivel === 1) lista.push('herramientasCarga');
  cachePermisos.set(nivel, lista);
  return lista;
}

/** Todas las páginas activas de la tabla rutas. */
export function paginasActivas(): string[] {
  return consultar("SELECT nombre_ruta FROM rutas WHERE estado = 'activo' ORDER BY nombre_ruta").map((f) => f[0]);
}

export function puede(nivel: number, pagina: string) {
  const p = pagina.toLowerCase();
  return permisos(nivel).some((x) => x.toLowerCase() === p);
}
