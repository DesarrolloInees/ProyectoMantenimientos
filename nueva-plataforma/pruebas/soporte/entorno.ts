import path from 'node:path';
import fs from 'node:fs';
import dotenv from 'dotenv';

const RAIZ = path.resolve(__dirname, '..');
dotenv.config({ path: path.join(RAIZ, '.env.pruebas'), quiet: true });

function leer(nombre: string, porDefecto = ''): string {
  return (process.env[nombre] ?? porDefecto).trim();
}

export const ENTORNO = {
  raiz: RAIZ,
  baseUrl: leer('BASE_URL', 'http://localhost:8081').replace(/\/+$/, ''),
  admin: { usuario: leer('ADMIN_USUARIO'), clave: leer('ADMIN_CLAVE') },
  db: {
    host: leer('DB_HOST', '127.0.0.1'),
    port: Number(leer('DB_PORT', '3306')),
    user: leer('DB_USUARIO', 'root'),
    password: leer('DB_CLAVE'),
    database: leer('DB_NOMBRE', 'inees_mantenimientos')
  },
  mariadbBin: leer('MARIADB_BIN'),
  legacyRoot: leer('LEGACY_ROOT', path.resolve(RAIZ, '..', 'almacenamiento')),
  // Sin valor por defecto: la clave de los usuarios zz_qa_* (uno es administrador) no va en el repositorio.
  qaClave: leer('QA_CLAVE'),
  chrome: leer('CHROME_PATH', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'),
  escritura: leer('PRUEBAS_ESCRITURA') === '1',
  /** Carpeta de trabajo de las pruebas (sesiones, inventario, respaldo). No se sube al repositorio. */
  estado: path.join(RAIZ, '.estado')
};

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/i;

/**
 * Candado: las pruebas que escriben datos y restauran la base SOLO corren contra una instalación local.
 * Nunca contra producción, aunque alguien cambie BASE_URL o DB_HOST por error.
 */
export function exigirLocal() {
  const host = new URL(ENTORNO.baseUrl).hostname;
  if (!LOCAL.test(host) || !LOCAL.test(ENTORNO.db.host)) {
    throw new Error(
      `Pruebas de escritura bloqueadas: BASE_URL (${host}) y DB_HOST (${ENTORNO.db.host}) deben ser localhost. ` +
        'Estas pruebas crean datos y restauran la base al terminar.'
    );
  }
}

export function asegurarCarpeta(p: string) {
  fs.mkdirSync(p, { recursive: true });
  return p;
}

/** Ruta de un archivo dentro de .estado/ */
export function estado(...partes: string[]) {
  return path.join(ENTORNO.estado, ...partes);
}

/** Fecha local aaaa-mm-dd (la del servidor y la base, que corren en el mismo equipo). */
export function hoyISO(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
