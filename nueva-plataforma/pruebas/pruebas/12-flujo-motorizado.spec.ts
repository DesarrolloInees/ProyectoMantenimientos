import { devices, expect, request, test } from '@playwright/test';
import { fila, valor } from '../soporte/db';
import { ENTORNO, hoyISO } from '../soporte/entorno';
import { deslizarConGesto, deslizarConTeclado, elegir, firmar, horaMas } from '../soporte/interfaz';
import { vigilar } from '../soporte/pantalla';
import { ROLES, sesionDe } from '../soporte/roles';
import { leerSemilla } from '../soporte/semilla';
import { contextoCon } from '../soporte/sesion';

/**
 * FLU-MOT · El día del motorizado de punta a punta, en un celular con GPS (el técnico de prueba tiene 2 servicios
 * programados hoy y remisiones disponibles, sembrados por la preparación):
 *   marcar la entrada deslizando → ver el siguiente punto → iniciar el servicio deslizando → diligenciar el reporte con
 *   firma → el servicio queda terminado (hora de salida, remisión usada) → el día avanza → el PDF del servicio sale.
 * Escritura: solo con PRUEBAS_ESCRITURA=1.
 */

test.skip(!ENTORNO.escritura, 'Prueba de escritura: corre con PRUEBAS_ESCRITURA=1 (la base se respalda y se restaura).');
test.describe.configure({ mode: 'serial' });

test.use({
  storageState: sesionDe('tecnico'),
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  userAgent: devices['Pixel 7'].userAgent,
  permissions: ['geolocation'],
  geolocation: { latitude: 10.9878, longitude: -74.7889 }
});

let servicioTerminado = 0;

test('FLU-MOT-01 Hoy muestra los servicios programados del técnico y el avance «0 de 2»', async ({ page }) => {
  const s = leerSemilla();
  expect(s.servicios.length, 'la preparación sembró los servicios').toBe(2);
  await page.goto('/inicio');
  await expect(page.locator('.m-avance')).toContainText(/0 de 2/);
  await expect(page.getByRole('heading', { name: 'Siguiente punto' }).or(page.getByText('Siguiente punto').first())).toBeVisible();
  await expect(page.locator('.m-franja')).toHaveCount(2);
});

test('FLU-MOT-02 marcar la entrada deslizando guarda la hora y la ubicación', async ({ page }) => {
  const s = leerSemilla();
  const r = await vigilar(page, { soloLectura: false, aceptarDialogos: true });
  await page.goto('/inicio');
  await deslizarConTeclado(page, /Desliza para marcar entrada/);
  await expect(page.getByLabel('Entrada del día')).toBeVisible({ timeout: 20_000 });
  const turno = await fila<any>('SELECT hora_entrada, latitud, longitud FROM turno_tecnico WHERE id_tecnico = ? AND fecha = ? ORDER BY id_turno DESC LIMIT 1', [s.idTecnico, hoyISO()]);
  expect(turno, 'quedó el turno del día').toBeTruthy();
  expect(Number(turno.latitud)).toBeCloseTo(10.9878, 2);
  expect(r.erroresJs).toEqual([]);
  expect(r.api5xx).toEqual([]);
});

test('FLU-MOT-03 iniciar el servicio deslizando guarda la llegada y abre el reporte', async ({ page }) => {
  const s = leerSemilla();
  await vigilar(page, { soloLectura: false, aceptarDialogos: true });
  await page.goto('/inicio');
  await deslizarConTeclado(page, /Desliza para iniciar servicio/);
  await expect(page).toHaveURL(/\/tecnicoReporte\?orden=\d+/, { timeout: 30_000 });
  servicioTerminado = Number(new URL(page.url()).searchParams.get('orden'));
  expect(s.servicios).toContain(servicioTerminado);
  const llegada = await valor<string>('SELECT hora_entrada FROM ordenes_servicio WHERE id_ordenes_servicio = ?', [servicioTerminado]);
  expect(llegada, 'quedó la hora de llegada').toBeTruthy();
});

test('FLU-MOT-04 el reporte con firma termina el servicio y usa la remisión', async ({ page }) => {
  test.setTimeout(150_000);
  const s = leerSemilla();
  const r = await vigilar(page, { soloLectura: false, aceptarDialogos: true });
  await page.goto(`/tecnicoReporte?orden=${servicioTerminado}`);
  await expect(page.getByText('Tipo de Servicio')).toBeVisible();

  await test.step('diligenciar', async () => {
    await elegir(page, '- Seleccione Tipo -', /PREVENTIVO/i).catch(() => elegir(page, '- Seleccione Tipo -'));
    await elegir(page, '- Seleccione Remisión -', s.remisiones[0]);
    // Horas con máscara «HH:MM»: la entrada viene de «iniciar servicio»; la salida se escribe en cifras.
    const entrada = page.getByPlaceholder('HH:MM (ej: 1330)');
    if (!(await entrada.inputValue())) {
      await entrada.pressSequentially(horaMas(-30).replace(':', ''));
      await entrada.blur();
    }
    const salida = page.getByPlaceholder('HH:MM (ej: 1745)');
    await salida.pressSequentially(horaMas(5).replace(':', ''));
    await salida.blur();
    await elegir(page, '- Seleccione Estado -');
    await page.getByPlaceholder('Describa el trabajo realizado...').fill('ZZ QA: limpieza general, prueba de dispensado y verificación de sensores.');
    await elegir(page, '- Seleccione Calificación -').catch(() => {});
    await firmar(page);
  });

  await test.step('guardar y finalizar', async () => {
    await page.getByRole('button', { name: /GUARDAR Y FINALIZAR/ }).click();
    const ok = page.locator('.swal2-popup').filter({ hasText: /Éxito/ });
    await expect(ok, `diálogos: ${r.dialogos.join(' | ')}`).toBeVisible({ timeout: 60_000 });
    await ok.locator('.swal2-confirm').click();
    await expect(page).toHaveURL(/\/tecnicoProgramacion/);
  });

  await test.step('verificar en la base', async () => {
    const o = await fila<any>('SELECT hora_salida, numero_remision, actividades_realizadas FROM ordenes_servicio WHERE id_ordenes_servicio = ?', [servicioTerminado]);
    expect(o.hora_salida, 'hora de salida').toBeTruthy();
    expect(o.numero_remision).toBe(s.remisiones[0]);
    expect(o.actividades_realizadas).toContain('ZZ QA');
    const estado = await valor<string>(
      'SELECT e.nombre_estado FROM control_remisiones c JOIN estados_remision e ON e.id_estado = c.id_estado WHERE c.numero_remision = ? AND c.id_tecnico = ?',
      [s.remisiones[0], s.idTecnico]
    );
    expect(estado, 'la remisión quedó usada').toBe('USADA');
  });
  expect(r.erroresJs).toEqual([]);
  expect(r.api5xx).toEqual([]);
});

test('FLU-MOT-05 el día avanza a «1 de 2» y el servicio terminado se ve con ✓', async ({ page }) => {
  await page.goto('/inicio');
  await expect(page.locator('.m-avance')).toContainText(/1 de 2/);
  await expect(page.locator('.m-fila-hecha')).toHaveCount(1);
  await expect(page.locator('.m-franja-hecho')).toHaveCount(1);
});

test('FLU-MOT-06 el siguiente servicio también se inicia con el gesto de deslizar', async ({ page }) => {
  await vigilar(page, { soloLectura: false, aceptarDialogos: true });
  await page.goto('/inicio');
  await deslizarConGesto(page, /Desliza para iniciar servicio/);
  await expect(page).toHaveURL(/\/tecnicoReporte\?orden=\d+/, { timeout: 30_000 });
  expect(Number(new URL(page.url()).searchParams.get('orden'))).not.toBe(servicioTerminado);
});

test('FLU-MOT-07 la oficina descarga el PDF del servicio terminado', async () => {
  test.setTimeout(150_000);
  const api = await contextoCon(ROLES.admin.usuario, ENTORNO.qaClave);
  const r = await api.get(`/api/pdfServicio?accion=generar&id=${servicioTerminado}`, { timeout: 140_000 });
  const sesion = await (await api.get('/api/sesion')).json();
  expect(r.status(), `servicio #${servicioTerminado} como nivel ${sesion.nivel_acceso} (${sesion.usuario_name}, ${sesion.permisos?.length} permisos, pdfServicio: ${sesion.permisos?.includes('pdfServicio')}): ${(await r.text()).slice(0, 200)}`).toBe(200);
  const cuerpo = await r.body();
  expect(cuerpo.subarray(0, 5).toString()).toBe('%PDF-');
  await api.dispose();
});

test('FLU-MOT-08 el técnico no puede abrir el reporte de un servicio ajeno', async () => {
  const otro = await valor<number>('SELECT id_ordenes_servicio FROM ordenes_servicio WHERE id_tecnico <> ? ORDER BY id_ordenes_servicio DESC LIMIT 1', [leerSemilla().idTecnico]);
  const api = await request.newContext({ baseURL: ENTORNO.baseUrl, storageState: sesionDe('tecnico') });
  const r = await (await api.get(`/api/tecnicoReporte?accion=index&orden=${otro}`)).json().catch(() => ({}));
  expect(JSON.stringify(r), 'no debe entregar los datos de una orden de otro técnico').not.toContain(`"id_ordenes_servicio":${otro}`);
  await api.dispose();
});
