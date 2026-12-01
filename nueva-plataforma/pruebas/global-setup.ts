import fs from 'node:fs';
import { request } from '@playwright/test';
import { ENTORNO, asegurarCarpeta, estado, exigirLocal } from './soporte/entorno';
import { fotografiarArchivos, hayRespaldo, respaldarBase } from './soporte/respaldo';
import { sembrar } from './soporte/semilla';
import { ROLES, Rol, sesionDe } from './soporte/roles';
import { iniciarSesion } from './soporte/sesion';
import { cerrarDb } from './soporte/db';

/**
 * Preparación global (una vez por corrida):
 *  1. Verifica que la plataforma responda.
 *  2. Con PRUEBAS_ESCRITURA=1: respalda la base local y anota los archivos subidos que ya existen.
 *  3. Siembra los usuarios de prueba (y, con escritura, servicios y remisiones del técnico de prueba).
 *  4. Inicia sesión con cada rol y guarda la sesión para las pruebas.
 */
export default async function preparar() {
  if (!ENTORNO.qaClave) {
    throw new Error('Falta QA_CLAVE en .env.pruebas: es la clave de los usuarios temporales zz_qa_* (ver .env.pruebas.ejemplo).');
  }
  asegurarCarpeta(ENTORNO.estado);
  asegurarCarpeta(estado('sesiones'));

  const ctx = await request.newContext({ baseURL: ENTORNO.baseUrl });
  const salud = await ctx.get('/api/sesion').catch((e) => {
    throw new Error(`La plataforma no responde en ${ENTORNO.baseUrl}. ¿Está corriendo el backend? (${e.message})`);
  });
  if (!salud.ok()) throw new Error(`/api/sesion respondió ${salud.status()} en ${ENTORNO.baseUrl}`);

  if (ENTORNO.escritura) {
    exigirLocal();
    if (hayRespaldo()) {
      throw new Error(
        'Quedó un respaldo de una corrida anterior sin restaurar (.estado/respaldo-antes-de-pruebas.sql). ' +
          'Restáurelo con «npm run restaurar» o bórrelo si ya no aplica, y vuelva a correr.'
      );
    }
    const r = respaldarBase();
    fotografiarArchivos();
    console.log(`  Base respaldada (${(r.bytes / 1024 / 1024).toFixed(1)} MB). Se restaura al terminar.`);
  }

  const semilla = await sembrar(ENTORNO.escritura);
  await cerrarDb();
  console.log(`  Usuarios de prueba listos (técnico de prueba #${semilla.idTecnico}${semilla.servicios.length ? `, servicios ${semilla.servicios.join(', ')}` : ''}).`);

  for (const rol of Object.keys(ROLES) as Rol[]) {
    const c = await request.newContext({ baseURL: ENTORNO.baseUrl });
    const r = await iniciarSesion(c, ROLES[rol].usuario, ENTORNO.qaClave);
    if (r.cuerpo?.status !== 'success') throw new Error(`No se pudo iniciar sesión como ${ROLES[rol].usuario}: ${JSON.stringify(r.cuerpo)}`);
    await c.storageState({ path: sesionDe(rol) });
    await c.dispose();
  }

  fs.writeFileSync(estado('corrida.json'), JSON.stringify({ inicio: new Date().toISOString(), escritura: ENTORNO.escritura, baseUrl: ENTORNO.baseUrl }));
  await ctx.dispose();
}
