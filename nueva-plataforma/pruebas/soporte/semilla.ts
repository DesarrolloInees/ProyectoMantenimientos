import fs from 'node:fs';
import bcrypt from 'bcryptjs';
import { ejecutar, fila, filas, valor } from './db';
import { ENTORNO, hoyISO } from './entorno';
import { ROLES, USUARIO_FORZADO, semillaArchivo } from './roles';

export interface Semilla {
  usuarios: Record<string, number>;
  idTecnico: number;
  /** Servicios programados hoy al técnico de prueba (solo en modo escritura). */
  servicios: number[];
  remisiones: string[];
  fecha: string;
}

function hashClave(clave: string) {
  // El backend usa BCrypt $2y$ (compatible con PHP password_hash).
  return bcrypt.hashSync(clave, 10).replace(/^\$2[ab]\$/, '$2y$');
}

async function crearUsuario(u: { usuario: string; nivel: number; nombre: string; cargo: string }, forzar = false) {
  const existente = await valor<number>('SELECT usuario_id FROM usuarios WHERE usuario = ?', [u.usuario]);
  const datos = [u.nombre, u.cargo, `${u.usuario}@prueba.invalid`, hashClave(ENTORNO.qaClave), forzar ? 1 : 0, u.nivel];
  if (existente) {
    await ejecutar(
      "UPDATE usuarios SET nombre = ?, cargo = ?, email = ?, password_hash = ?, forzar_cambio_pwd = ?, nivel_acceso = ?, estado = 'activo' WHERE usuario_id = ?",
      [...datos, existente]
    );
    return existente;
  }
  const r = await ejecutar(
    "INSERT INTO usuarios (nombre, cargo, email, password_hash, forzar_cambio_pwd, nivel_acceso, estado, usuario, cedula, celular) VALUES (?, ?, ?, ?, ?, ?, 'activo', ?, ?, '3000000000')",
    [...datos, u.usuario, '99' + String(Date.now()).slice(-8)]
  );
  return r.id;
}

/**
 * Prepara los datos de prueba:
 *  - siempre: un usuario por rol (zz_qa_*) y el técnico de prueba enlazado al usuario técnico;
 *  - con escritura: además, dos servicios programados hoy y remisiones DISPONIBLES para ese técnico.
 */
export async function sembrar(escritura: boolean): Promise<Semilla> {
  const usuarios: Record<string, number> = {};
  for (const [rol, u] of Object.entries(ROLES)) usuarios[rol] = await crearUsuario(u);
  usuarios['forzado'] = await crearUsuario(USUARIO_FORZADO, true);

  let idTecnico = await valor<number>('SELECT id_tecnico FROM tecnico WHERE usuario_id = ?', [usuarios['tecnico']]);
  if (!idTecnico) {
    idTecnico = (await ejecutar("INSERT INTO tecnico (nombre_tecnico, codigo_ruta, usuario_id, estado) VALUES ('ZZ QA TECNICO', 'QA', ?, 1)", [usuarios['tecnico']])).id;
  }

  const semilla: Semilla = { usuarios, idTecnico, servicios: [], remisiones: [], fecha: hoyISO() };

  if (escritura) {
    // Un servicio real como plantilla: mismo cliente, punto, máquina y modalidad, asignado al técnico de prueba hoy.
    const base = await fila<any>(
      "SELECT o.id_cliente, o.id_punto, o.id_maquina, o.id_modalidad FROM ordenes_servicio o JOIN punto p ON p.id_punto = o.id_punto WHERE o.id_maquina IS NOT NULL AND o.id_punto IS NOT NULL ORDER BY o.id_ordenes_servicio DESC LIMIT 1"
    );
    for (let i = 0; i < 2; i++) {
      const r = await ejecutar(
        'INSERT INTO ordenes_servicio (id_cliente, id_punto, id_maquina, id_modalidad, id_tecnico, fecha_visita, estado, tiempo_servicio) VALUES (?, ?, ?, ?, ?, ?, 2, "00:00")',
        [base.id_cliente, base.id_punto, base.id_maquina, base.id_modalidad, idTecnico, semilla.fecha]
      );
      semilla.servicios.push(r.id);
    }
    const disponible = await valor<number>("SELECT id_estado FROM estados_remision WHERE nombre_estado = 'DISPONIBLE' LIMIT 1");
    for (let i = 1; i <= 4; i++) {
      const numero = String(990000 + i);
      await ejecutar('INSERT INTO control_remisiones (numero_remision, id_tecnico, id_estado) VALUES (?, ?, ?)', [numero, idTecnico, disponible ?? 3]);
      semilla.remisiones.push(numero);
    }
  }

  fs.writeFileSync(semillaArchivo(), JSON.stringify(semilla, null, 2));
  return semilla;
}

export function leerSemilla(): Semilla {
  return JSON.parse(fs.readFileSync(semillaArchivo(), 'utf8'));
}

/** Modo lectura: quita solo lo que se sembró (en escritura se restaura la base completa). */
export async function quitarSemilla() {
  const ids = (await filas<{ usuario_id: number }>("SELECT usuario_id FROM usuarios WHERE usuario LIKE 'zz\\_qa\\_%'")).map((f) => f.usuario_id);
  if (!ids.length) return;
  const tecnicos = (await filas<{ id_tecnico: number }>('SELECT id_tecnico FROM tecnico WHERE usuario_id IN (?)', [ids])).map((f) => f.id_tecnico);
  if (tecnicos.length) await ejecutar('DELETE FROM monitoreo_motorizados_live WHERE id_tecnico IN (?)', [tecnicos]);
  await ejecutar('DELETE FROM login WHERE usuario_id IN (?)', [ids]);
  await ejecutar('DELETE FROM tecnico WHERE usuario_id IN (?)', [ids]);
  await ejecutar('DELETE FROM usuarios WHERE usuario_id IN (?)', [ids]);
}
