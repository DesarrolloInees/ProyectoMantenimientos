import { devices, expect, test } from '@playwright/test';
import { fila, valor } from '../soporte/db';
import { ENTORNO } from '../soporte/entorno';
import { elegir, fotoDePrueba, horaMas } from '../soporte/interfaz';
import { vigilar } from '../soporte/pantalla';
import { ROLES, sesionDe } from '../soporte/roles';
import { leerSemilla } from '../soporte/semilla';
import { contextoCon } from '../soporte/sesion';

/**
 * FLU-REG · Lo que el motorizado registra desde el menú y lo que la oficina hace con eso:
 *   parqueadero con foto de la factura → aparece en su historial y en la administración de parqueaderos;
 *   hora extra con justificación → aparece en su historial → el supervisor la aprueba.
 * Escritura: solo con PRUEBAS_ESCRITURA=1.
 */

test.skip(!ENTORNO.escritura, 'Prueba de escritura: corre con PRUEBAS_ESCRITURA=1 (la base se respalda y se restaura).');
test.describe.configure({ mode: 'serial' });

const FACTURA = `ZZQA-${String(Date.now()).slice(-6)}`;
const JUSTIFICACION = `ZZ QA hora extra ${String(Date.now()).slice(-6)}: cierre de punto con novedad.`;

const CELULAR = {
  storageState: sesionDe('tecnico'),
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  userAgent: devices['Pixel 7'].userAgent,
  permissions: ['geolocation'],
  geolocation: { latitude: 10.9878, longitude: -74.7889 }
};

test.describe('FLU-REG · técnico', () => {
  test.use(CELULAR);

  test('FLU-REG-01 registrar un parqueadero con foto de la factura', async ({ page }) => {
    const r = await vigilar(page, { soloLectura: false, aceptarDialogos: true });
    await page.goto('/parqueaderoCrear');
    const horas = page.locator('input[type="time"]');
    await horas.nth(0).fill(horaMas(-60));
    await horas.nth(1).fill(horaMas(-10));
    await elegir(page, '- Seleccione el Punto -');
    await page.getByPlaceholder('Ej: 15000').fill('4500');
    await page.getByPlaceholder('Ej: A-12345').fill(FACTURA);
    await page.locator('input[type="file"]').first().setInputFiles(fotoDePrueba());
    await expect(page.getByText('¡Foto seleccionada!')).toBeVisible();
    await page.getByRole('button', { name: /SUBIR FACTURA/ }).click();
    await expect.poll(async () => valor<number>('SELECT COUNT(*) FROM facturas_parqueadero WHERE numero_factura = ?', [FACTURA]), { timeout: 30_000 }).toBe(1);
    const f = await fila<any>('SELECT id_tecnico, valor_factura FROM facturas_parqueadero WHERE numero_factura = ?', [FACTURA]);
    expect(Number(f.id_tecnico)).toBe(leerSemilla().idTecnico);
    expect(Number(f.valor_factura)).toBe(4500);
    expect(r.erroresJs).toEqual([]);
    expect(r.api5xx).toEqual([]);
  });

  test('FLU-REG-02 el parqueadero aparece en «Mis parqueaderos»', async ({ page }) => {
    await page.goto('/parqueaderoHistorial');
    await expect(page.getByText(FACTURA)).toBeVisible();
  });

  test('FLU-REG-03 reportar una hora extra con justificación', async ({ page }) => {
    const r = await vigilar(page, { soloLectura: false, aceptarDialogos: true });
    await page.goto('/horaExtraCrear');
    const horas = page.locator('input[type="time"]');
    await horas.nth(0).fill('18:00');
    await horas.nth(1).fill('20:30');
    // V-11.02: las horas se muestran en horas.minutos (2 h 30 min = «2.30»), no en decimal.
    await expect(page.getByText(/2\.30 hrs/)).toBeVisible();
    await elegir(page, '- Seleccione Cliente -');
    await elegir(page, '- Seleccione el Punto -');
    await page.getByPlaceholder('Describe por qué te quedaste hasta tarde...').fill(JUSTIFICACION);
    await page.getByRole('button', { name: /ENVIAR REPORTE/ }).click();
    await expect
      .poll(async () => valor<number>('SELECT COUNT(*) FROM registro_horas_extra WHERE justificacion_tecnico = ?', [JUSTIFICACION]), { timeout: 30_000 })
      .toBe(1);
    // …pero en la base se guardan en decimal (2.50), para que las sumas de nómina cuadren.
    expect(Number(await valor<number>('SELECT total_horas FROM registro_horas_extra WHERE justificacion_tecnico = ?', [JUSTIFICACION]))).toBe(2.5);
    expect(r.erroresJs).toEqual([]);
    expect(r.api5xx).toEqual([]);
  });

  test('FLU-REG-04 la hora extra aparece en «Mis horas extra» como pendiente', async ({ page }) => {
    await page.goto('/horaExtraHistorial');
    const tarjeta = page.locator('div').filter({ hasText: JUSTIFICACION.slice(0, 30) }).last();
    await expect(tarjeta).toBeVisible();
    await expect(page.getByText(/PENDIENTE/i).first()).toBeVisible();
    await expect(page.getByText('2.30 hrs').first()).toBeVisible();
  });
});

test.describe('FLU-REG · oficina', () => {
  test.use({ storageState: sesionDe('admin') });

  test('FLU-REG-05 la administración de parqueaderos lista la factura del técnico', async ({ page }) => {
    await page.goto('/parqueaderoAdmin');
    await page.getByPlaceholder('Buscar en la tabla').fill(FACTURA);
    await expect(page.getByRole('cell', { name: FACTURA })).toBeVisible();
  });

  test('FLU-REG-06 el supervisor aprueba la hora extra y el estado queda guardado', async () => {
    const registro = await fila<any>('SELECT id_registro_he FROM registro_horas_extra WHERE justificacion_tecnico = ?', [JUSTIFICACION]);
    const aprobado = await valor<number>("SELECT id_estado FROM estados_aprobacion_he WHERE UPPER(nombre_estado) LIKE 'APROB%' LIMIT 1");
    expect(registro && aprobado, 'registro y estado «aprobado» existen').toBeTruthy();
    const api = await contextoCon(ROLES.supervisor.usuario, ENTORNO.qaClave);
    const r = await (
      await api.post('/api/horaExtraAdmin?accion=ajaxCambiarEstado', {
        form: { id_registro: String(registro.id_registro_he), id_estado: String(aprobado), observacion: 'ZZ QA aprobada' }
      })
    ).json();
    expect(r.success ?? r.status === 'success', JSON.stringify(r)).toBeTruthy();
    const estado = await valor<number>('SELECT id_estado_aprobacion FROM registro_horas_extra WHERE id_registro_he = ?', [registro.id_registro_he]);
    expect(Number(estado)).toBe(Number(aprobado));
    await api.dispose();
  });
});
