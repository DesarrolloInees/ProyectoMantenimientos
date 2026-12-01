// Restaura a mano el respaldo que dejó una corrida de escritura interrumpida (npm run restaurar).
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
require('dotenv').config({ path: path.join(__dirname, '.env.pruebas'), quiet: true });

const archivo = path.join(__dirname, '.estado', 'respaldo-antes-de-pruebas.sql');
if (!fs.existsSync(archivo)) {
  console.log('No hay respaldo pendiente: la base ya está como antes de las pruebas.');
  process.exit(0);
}
const host = process.env.DB_HOST || '127.0.0.1';
if (!/^(localhost|127\.0\.0\.1)$/.test(host)) {
  console.error('Solo se restaura una base local.');
  process.exit(1);
}
const exe = path.join(process.env.MARIADB_BIN || '', process.platform === 'win32' ? 'mariadb.exe' : 'mariadb');
const args = [`-h${host}`, `-P${process.env.DB_PORT || 3306}`, `-u${process.env.DB_USUARIO || 'root'}`, '--default-character-set=utf8mb4'];
if (process.env.DB_CLAVE) args.push(`-p${process.env.DB_CLAVE}`);
args.push(process.env.DB_NOMBRE || 'inees_mantenimientos');
const r = spawnSync(exe, args, { input: fs.readFileSync(archivo), maxBuffer: 64 * 1024 * 1024 });
if (r.status !== 0) {
  console.error('No se pudo restaurar:', r.stderr?.toString() || r.error?.message);
  process.exit(1);
}
fs.rmSync(archivo);
console.log('Base restaurada al estado anterior a las pruebas.');
