import { estado } from './entorno';

/** Usuarios de prueba que crea la suite (prefijo zz_qa_, fáciles de encontrar y de borrar). */
export const ROLES = {
  admin: { usuario: 'zz_qa_admin', nivel: 1, nombre: 'ZZ QA Administrador', cargo: 'Administrador (QA)' },
  tecnico: { usuario: 'zz_qa_tecnico', nivel: 3, nombre: 'ZZ QA Tecnico', cargo: 'Técnico Motorizado (QA)' },
  prosegur: { usuario: 'zz_qa_prosegur', nivel: 4, nombre: 'ZZ QA Prosegur', cargo: 'Analista Prosegur (QA)' },
  supervisor: { usuario: 'zz_qa_supervisor', nivel: 5, nombre: 'ZZ QA Supervisor', cargo: 'Supervisor de motorizados (QA)' }
} as const;

export type Rol = keyof typeof ROLES;

/** Usuario con cambio de contraseña obligatorio (prueba de /cambiarPassword). */
export const USUARIO_FORZADO = { usuario: 'zz_qa_forzado', nivel: 1, nombre: 'ZZ QA Cambio Obligatorio', cargo: 'QA' };

/** Sesión guardada de cada rol (la crea global-setup). */
export function sesionDe(rol: Rol) {
  return estado('sesiones', `${rol}.json`);
}

/** Datos que la preparación deja para las pruebas (ids del técnico de prueba, servicios sembrados, etc.). */
export function semillaArchivo() {
  return estado('semilla.json');
}
