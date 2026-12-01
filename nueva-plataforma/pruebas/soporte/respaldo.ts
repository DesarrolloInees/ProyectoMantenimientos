import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ENTORNO, estado, exigirLocal } from './entorno';

/**
 * Respaldo y restauración de la base LOCAL alrededor de las pruebas de escritura, más la limpieza de las fotos que
 * suben las pruebas. Así la copia local queda exactamente como estaba antes de correr la suite.
 */

const ARCHIVO_SQL = () => estado('respaldo-antes-de-pruebas.sql');
const ARCHIVO_LISTA = () => estado('archivos-antes-de-pruebas.json');
/** Carpetas donde el backend guarda lo que suben los usuarios (mismas del PHP). */
const CARPETAS_SUBIDAS = ['uploads', 'app/uploads', 'imagenes', 'app/imagenes', 'app/temp'];

function bin(nombre: string) {
  const exe = process.platform === 'win32' ? `${nombre}.exe` : nombre;
  return ENTORNO.mariadbBin ? path.join(ENTORNO.mariadbBin, exe) : exe;
}

function argsConexion() {
  const d = ENTORNO.db;
  const a = [`-h${d.host}`, `-P${d.port}`, `-u${d.user}`];
  if (d.password) a.push(`-p${d.password}`);
  return a;
}

export function respaldarBase() {
  exigirLocal();
  const r = spawnSync(bin('mariadb-dump'), [...argsConexion(), '--single-transaction', '--routines', '--triggers', '--add-drop-table', ENTORNO.db.database], {
    maxBuffer: 1024 * 1024 * 1024
  });
  if (r.status !== 0) throw new Error('No se pudo respaldar la base: ' + (r.stderr?.toString() || r.error?.message));
  fs.writeFileSync(ARCHIVO_SQL(), r.stdout);
  return { bytes: r.stdout.length, archivo: ARCHIVO_SQL() };
}

export function hayRespaldo() {
  return fs.existsSync(ARCHIVO_SQL());
}

export function restaurarBase() {
  exigirLocal();
  if (!hayRespaldo()) throw new Error('No hay respaldo para restaurar: ' + ARCHIVO_SQL());
  const r = spawnSync(bin('mariadb'), [...argsConexion(), '--default-character-set=utf8mb4', ENTORNO.db.database], {
    input: fs.readFileSync(ARCHIVO_SQL()),
    maxBuffer: 64 * 1024 * 1024
  });
  if (r.status !== 0) throw new Error('No se pudo restaurar la base: ' + (r.stderr?.toString() || r.error?.message));
  fs.rmSync(ARCHIVO_SQL());
}

function listar(dir: string, salida: string[]) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) listar(p, salida);
    else salida.push(p);
  }
}

function archivosSubidos() {
  const todos: string[] = [];
  for (const c of CARPETAS_SUBIDAS) listar(path.join(ENTORNO.legacyRoot, c), todos);
  return todos;
}

export function fotografiarArchivos() {
  fs.writeFileSync(ARCHIVO_LISTA(), JSON.stringify(archivosSubidos()));
}

/** Borra solo los archivos que aparecieron durante las pruebas en las carpetas de subidas. */
export function limpiarArchivosNuevos() {
  if (!fs.existsSync(ARCHIVO_LISTA())) return [];
  const antes = new Set<string>(JSON.parse(fs.readFileSync(ARCHIVO_LISTA(), 'utf8')));
  const nuevos = archivosSubidos().filter((p) => !antes.has(p));
  for (const p of nuevos) fs.rmSync(p, { force: true });
  fs.rmSync(ARCHIVO_LISTA());
  return nuevos;
}
