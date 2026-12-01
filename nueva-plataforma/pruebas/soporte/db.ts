import mysql from 'mysql2/promise';
import { ENTORNO } from './entorno';

let pool: mysql.Pool | null = null;

function conexion() {
  if (!pool) {
    pool = mysql.createPool({ ...ENTORNO.db, connectionLimit: 4, dateStrings: true, charset: 'utf8mb4' });
  }
  return pool;
}

/** Filas de una consulta (parámetros con nombre :x o posicionales ?). */
export async function filas<T = any>(sql: string, params: any = []): Promise<T[]> {
  const [r] = await conexion().query({ sql, namedPlaceholders: !Array.isArray(params) }, params);
  return r as T[];
}

export async function fila<T = any>(sql: string, params: any = []): Promise<T | undefined> {
  return (await filas<T>(sql, params))[0];
}

export async function valor<T = any>(sql: string, params: any = []): Promise<T | undefined> {
  const f = await fila<Record<string, T>>(sql, params);
  return f ? Object.values(f)[0] : undefined;
}

/** INSERT / UPDATE / DELETE. Devuelve el id insertado y las filas afectadas. */
export async function ejecutar(sql: string, params: any = []) {
  const [r] = await conexion().query({ sql, namedPlaceholders: !Array.isArray(params) }, params);
  const h = r as mysql.ResultSetHeader;
  return { id: h.insertId, afectadas: h.affectedRows };
}

export async function cerrarDb() {
  await pool?.end();
  pool = null;
}
