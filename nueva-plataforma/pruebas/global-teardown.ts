import { ENTORNO } from './soporte/entorno';
import { hayRespaldo, limpiarArchivosNuevos, restaurarBase } from './soporte/respaldo';
import { quitarSemilla } from './soporte/semilla';
import { cerrarDb } from './soporte/db';

/** Deja la instalación local como estaba: restaura la base y borra las fotos subidas (escritura) o quita los usuarios de prueba (lectura). */
export default async function cerrar() {
  if (ENTORNO.escritura && hayRespaldo()) {
    restaurarBase();
    const nuevos = limpiarArchivosNuevos();
    console.log(`  Base restaurada al estado anterior. Archivos de prueba borrados: ${nuevos.length}.`);
    return;
  }
  await quitarSemilla();
  await cerrarDb();
  console.log('  Usuarios de prueba quitados.');
}
