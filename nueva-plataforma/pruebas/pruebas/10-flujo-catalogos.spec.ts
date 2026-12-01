import { APIRequestContext, expect, test } from '@playwright/test';
import { ENTORNO } from '../soporte/entorno';
import { ROLES, sesionDe } from '../soporte/roles';
import { contextoCon } from '../soporte/sesion';

/**
 * FLU-CAT · Catálogos de administración (8): crear, ver en la lista, editar y eliminar, por la misma API que usan las
 * pantallas; y uno completo por la interfaz (delegaciones). Escritura: solo con PRUEBAS_ESCRITURA=1.
 */

test.skip(!ENTORNO.escritura, 'Prueba de escritura: corre con PRUEBAS_ESCRITURA=1 (la base se respalda y se restaura).');
// Cada catálogo es independiente: una falla no detiene a los demás.

const CATALOGOS = [
  { clave: 'calificacionServicio', id: 'id_calificacion', campo: 'nombre_calificacion' },
  { clave: 'delegacion', id: 'id_delegacion', campo: 'nombre_delegacion', estado: true },
  { clave: 'estadoMaquina', id: 'id_estado', campo: 'nombre_estado' },
  { clave: 'modalidadOperativa', id: 'id_modalidad', campo: 'nombre_modalidad' },
  { clave: 'tecnico', id: 'id_tecnico', campo: 'nombre_tecnico', estado: true },
  { clave: 'tipoMantenimiento', id: 'id_tipo_mantenimiento', campo: 'nombre_completo', estado: true },
  { clave: 'tipoMaquina', id: 'id_tipo_maquina', campo: 'nombre_tipo_maquina', estado: true },
  { clave: 'tipoUsuario', id: 'idTipoUsuario', campo: 'nombreTipoUsuario' }
];

let api: APIRequestContext;
test.beforeAll(async () => {
  api = await contextoCon(ROLES.admin.usuario, ENTORNO.qaClave);
});
test.afterAll(async () => api?.dispose());

async function lista(clave: string): Promise<any[]> {
  const r = await (await api.get(`/api/${clave}Ver?accion=index`)).json();
  return r.lista || [];
}

for (const c of CATALOGOS) {
  test(`FLU-CAT ${c.clave}: crear, editar y eliminar`, async () => {
    // Corto a propósito: la columna más angosta (calificación) admite 20 caracteres.
    const nombre = `ZZQA ${String(Date.now()).slice(-7)}`;
    let id: any;

    await test.step('crear', async () => {
      const r = await (await api.post(`/api/${c.clave}Crear?accion=index`, { multipart: { [c.campo]: nombre } })).json();
      expect(r.success, JSON.stringify(r)).toBeTruthy();
      const item = (await lista(c.clave)).find((x) => String(x[c.campo]).toUpperCase() === nombre);
      expect(item, 'aparece en la lista').toBeTruthy();
      id = item[c.id];
    });

    await test.step('abrir para editar', async () => {
      const r = await (await api.get(`/api/${c.clave}Editar?accion=index&id=${id}`)).json();
      expect(String(r.datos?.[c.campo]).toUpperCase()).toBe(nombre);
    });

    await test.step('editar', async () => {
      const nuevo = nombre + ' ED';
      const datos: Record<string, string> = { [c.campo]: nuevo, id: String(id), [c.id]: String(id) };
      if (c.estado) datos['estado'] = '1';
      const r = await (await api.post(`/api/${c.clave}Editar?accion=index`, { multipart: datos })).json();
      expect(r.success, JSON.stringify(r)).toBeTruthy();
      const item = (await lista(c.clave)).find((x) => String(x[c.id]) === String(id));
      expect(String(item?.[c.campo]).toUpperCase()).toBe(nuevo);
    });

    await test.step('eliminar', async () => {
      await api.post(`/api/${c.clave}Eliminar?accion=index`, { multipart: { id: String(id) } });
      const item = (await lista(c.clave)).find((x) => String(x[c.id]) === String(id));
      // Algunos catálogos borran y otros desactivan (estado 0): en ambos casos deja de estar activo.
      expect(!item || String(item.estado) === '0', 'ya no está activo en la lista').toBe(true);
    });
  });
}

test('FLU-CAT-LARGO un nombre más largo que la columna recibe un aviso claro, no un error de base de datos', async () => {
  test.fail(true, 'Hallazgo H-02: el backend no valida el largo y responde «Error al guardar en base de datos.»');
  const r = await (await api.post('/api/calificacionServicioCrear?accion=index', { multipart: { nombre_calificacion: 'ZZ QA ' + 'X'.repeat(40) } })).json();
  expect(r.success, 'no debe guardarse').toBeFalsy();
  expect(JSON.stringify(r.errores || r.message || ''), 'el aviso debe explicar el límite').not.toContain('Error al guardar en base de datos');
});

test.describe('FLU-CAT por la interfaz', () => {
  test.use({ storageState: sesionDe('admin') });

  test('FLU-CAT-UI delegaciones: crear desde el formulario y verla en la lista', async ({ page }) => {
    const nombre = `ZZ QA UI ${Date.now()}`;
    await page.goto('/delegacionCrear');
    await page.getByPlaceholder('Ej: Zona Norte').fill(nombre);
    await page.getByRole('button', { name: /Guardar|Crear/ }).click();
    await expect(page).toHaveURL(/\/delegacionVer/);
    await page.getByPlaceholder('Buscar en la tabla').fill(nombre);
    await expect(page.getByRole('cell', { name: nombre.toUpperCase() })).toBeVisible();
  });
});
