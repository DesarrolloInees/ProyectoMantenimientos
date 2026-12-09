import { devices, expect, request, test } from '@playwright/test';
import { ejecutar, fila, valor } from '../soporte/db';
import { ENTORNO, hoyISO } from '../soporte/entorno';
import fs from 'node:fs';
import { deslizarConGesto, deslizarConTeclado, elegir, firmar, fotoDePrueba } from '../soporte/interfaz';
import { vigilar } from '../soporte/pantalla';
import { ROLES, sesionDe } from '../soporte/roles';
import { leerSemilla } from '../soporte/semilla';
import { contextoCon } from '../soporte/sesion';

/**
 * FLU-MOT · El día del motorizado de punta a punta, en un celular con GPS (el técnico de prueba tiene 2 servicios
 * programados hoy y remisiones disponibles, sembrados por la preparación):
 *   marcar la entrada deslizando → ver el siguiente punto → iniciar el servicio deslizando → servicio guiado de 20 pasos
 *   (en orden, sin saltos, horas tomadas por el servidor) con firma → el servicio queda terminado (hora de salida,
 *   remisión usada) → el día avanza → el segundo servicio queda fallido → el PDF del servicio sale.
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

test('FLU-MOT-01b sin la entrada del día no se puede iniciar ningún servicio', async ({ page }) => {
  const s = leerSemilla();
  await page.goto('/inicio');
  await expect(page.getByText(/Primero marca tu entrada del día/).first()).toBeVisible();
  await expect(page.getByRole('button', { name: /Desliza para iniciar servicio/ })).toHaveCount(0);
  const r = await (
    await page.request.post('/api/tecnicoProgramacion?accion=ajaxIniciarServicio', { form: { id_orden: String(s.servicios[0]), latitud_inicio: '10.9878', longitud_inicio: '-74.7889' } })
  ).json();
  expect(r.success, 'el servidor también lo rechaza').toBe(false);
  expect(r.sin_entrada).toBe(true);
  expect(await valor<string>('SELECT hora_entrada FROM ordenes_servicio WHERE id_ordenes_servicio = ?', [s.servicios[0]]), 'no quedó iniciado').toBeNull();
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

test('FLU-MOT-04 el servicio guiado: pasos en orden, sin saltos, y al final queda terminado con la remisión usada', async ({ page }) => {
  test.setTimeout(180_000);
  const s = leerSemilla();
  const r = await vigilar(page, { soloLectura: false, aceptarDialogos: true });
  const titulo = page.locator('#m-paso-titulo');
  const continuar = async (siguiente: string | RegExp) => {
    await page.getByRole('button', { name: /Continuar/ }).click();
    await expect(titulo).toHaveText(siguiente);
  };
  await page.goto(`/tecnicoReporte?orden=${servicioTerminado}`);
  await expect(titulo).toHaveText(/primeros 5 minutos/);

  await test.step('no deja saltarse pasos', async () => {
    const x = await (await page.request.post('/api/tecnicoReporte?accion=flujoPaso', { data: { id_orden: servicioTerminado, paso: 5, datos: { numero_maquina: '1' } } })).json();
    expect(x.success, 'el paso 5 no se acepta estando en el 1').toBe(false);
    await expect(page.getByRole('button', { name: /Continuar/ }), 'sin responder no se puede seguir').toBeDisabled();
  });

  await test.step('llegada: ingreso en 5 minutos, hora de ingreso e inicio de la intervención', async () => {
    await page.getByRole('radio', { name: /Sí, me dieron ingreso/ }).click();
    await continuar('Hora de ingreso al punto');
    await deslizarConTeclado(page, /Desliza: ya entré al punto/);
    await expect(titulo).toHaveText('Inicio de la intervención');
    await deslizarConTeclado(page, /Desliza para iniciar la intervención/);
    await expect(titulo).toHaveText('Información de la máquina');
  });

  await test.step('máquina, remisión, fallas, estado inicial y novedad', async () => {
    await page.getByLabel('Número de máquina').fill('159');
    await page.getByLabel('Serial de la máquina').fill('ZZQA-001');
    await page.getByLabel('Serial del router').fill('N/A');
    await page.getByLabel('Serial de la UPS').fill('N/A');
    await continuar('Remisión del servicio');
    await elegir(page, '- Seleccione la remisión -', s.remisiones[0]);
    await continuar('Fallas de la máquina');
    await page.getByRole('button', { name: 'El cliente no reporta fallas' }).click();
    await continuar('Estado inicial y foto del antes');
    await page.getByRole('radio').first().click();
    await expect(page.getByRole('button', { name: /Continuar/ }), 'sin la foto del antes no se puede seguir').toBeDisabled();
    await page.locator('app-evidencias-tecnico input[type=file]').first().setInputFiles(fotoDePrueba());
    await expect(page.locator('app-evidencias-tecnico img')).toHaveCount(1, { timeout: 20_000 });
    await continuar('Novedad del estado inicial');
    await page.getByLabel('La máquina no tiene novedad al llegar').check();
    await continuar('Intervención');
  });

  await test.step('intervención, registro documental, tipo y componentes', async () => {
    await page.getByLabel(/Empecé por la limpieza/).check();
    await page.getByLabel('¿Qué le hiciste a la máquina?').fill('ZZ QA: limpieza general, prueba de dispensado y verificación de sensores.');
    await continuar('Registro documental');
    await page.getByLabel(/Realicé el registro documental/).check();
    await continuar('Tipo de servicio realizado');
    await page.getByRole('radio', { name: /PREVENTIVO/i }).first().click();
    await continuar('Componentes cambiados');
    await continuar('Evidencias fotográficas');
  });

  await test.step('evidencias: el botón se habilita con el mínimo de fotos', async () => {
    await expect(page.getByRole('button', { name: /Continuar/ })).toBeDisabled();
    const entradas = page.locator('app-evidencias-tecnico input[type=file]');
    for (const [i, n] of [[0, 3], [1, 1], [2, 4]] as const) {
      for (let k = 0; k < n; k++) {
        const antes = await page.locator('app-evidencias-tecnico img').count();
        await entradas.nth(i).setInputFiles(fotoDePrueba());
        await expect(page.locator('app-evidencias-tecnico img')).toHaveCount(antes + 1, { timeout: 20_000 });
      }
    }
    await continuar('Pendientes de la máquina');
  });

  await test.step('pendientes, estado final, modalidad, soporte, calificación y firma', async () => {
    await page.getByRole('button', { name: 'Sin pendientes' }).click();
    await page.getByRole('radio').first().click();
    await continuar('Modalidad operativa');
    await page.getByRole('radio').first().click();
    await continuar('Soporte remoto de Prosegur');
    await page.getByRole('radio', { name: 'Me atendió soporte remoto' }).click();
    await page.getByLabel('Nombre de la persona de soporte remoto de Prosegur').fill('ZZ QA Soporte');
    await continuar('Calificación del cliente');
    await page.getByRole('radio').first().click();
    await continuar('Firma del cliente');
    await page.getByLabel('Nombre de quien firma').fill('ZZ QA Cliente');
    await firmar(page);
    await continuar('Hora de salida');
  });

  await test.step('salida: deslizar termina el servicio', async () => {
    // V-11.12: la máquina del punto estaba «fuera de servicio»; al quedar OPERATIVA debe volver sola a operativa.
    await ejecutar(
      'UPDATE maquina SET activo_operativo = 0 WHERE estado = 1 AND id_punto = (SELECT id_punto FROM ordenes_servicio WHERE id_ordenes_servicio = ?)',
      [servicioTerminado]
    );
    await deslizarConTeclado(page, /Desliza para terminar el servicio/);
    await expect(page.getByText('Servicio terminado')).toBeVisible({ timeout: 60_000 });
    await page.getByRole('link', { name: /Ir al siguiente punto/ }).click();
    await expect(page).toHaveURL(/\/inicio/);
  });

  await test.step('verificar en la base', async () => {
    const o = await fila<any>('SELECT estado, hora_salida, numero_remision, actividades_realizadas, soporte_remoto FROM ordenes_servicio WHERE id_ordenes_servicio = ?', [servicioTerminado]);
    expect(o.estado).toBe(1);
    expect(o.hora_salida, 'hora de salida').toBeTruthy();
    expect(o.numero_remision).toBe(s.remisiones[0]);
    expect(o.actividades_realizadas).toContain('ZZ QA');
    expect(o.soporte_remoto).toBe('ZZ QA Soporte');
    const f = await fila<any>(
      'SELECT paso_actual, ingreso_5_min, hora_ingreso, hora_inicio_intervencion, limpieza_realizada, registro_documental FROM orden_servicio_flujo WHERE id_orden_servicio = ?',
      [servicioTerminado]
    );
    expect(f.paso_actual, 'el flujo quedó terminado').toBe(21);
    expect(f.ingreso_5_min).toBe(1);
    expect(f.hora_ingreso && f.hora_inicio_intervencion, 'horas tomadas por el servidor').toBeTruthy();
    expect([f.limpieza_realizada, f.registro_documental]).toEqual([1, 1]);
    const gps = await fila<any>('SELECT latitud_inicio, longitud_inicio, latitud_fin, longitud_fin FROM ordenes_servicio_complemento WHERE id_orden_servicio = ?', [servicioTerminado]);
    expect(Number(gps.latitud_inicio), 'GPS de llegada (iniciar servicio)').toBeCloseTo(10.9878, 3);
    expect(Number(gps.longitud_inicio)).toBeCloseTo(-74.7889, 3);
    expect(Number(gps.latitud_fin), 'GPS de salida (terminar servicio)').toBeCloseTo(10.9878, 3);
    expect(Number(gps.longitud_fin)).toBeCloseTo(-74.7889, 3);
    const estado = await valor<string>(
      'SELECT e.nombre_estado FROM control_remisiones c JOIN estados_remision e ON e.id_estado = c.id_estado WHERE c.numero_remision = ? AND c.id_tecnico = ?',
      [s.remisiones[0], s.idTecnico]
    );
    expect(estado, 'la remisión quedó usada').toBe('USADA');
    const inactivas = await valor<number>(
      'SELECT COUNT(*) FROM maquina WHERE estado = 1 AND activo_operativo = 0 AND id_punto = (SELECT id_punto FROM ordenes_servicio WHERE id_ordenes_servicio = ?)',
      [servicioTerminado]
    );
    expect(Number(inactivas), 'reportada OPERATIVA, la máquina sale de «fuera de servicio» (V-11.12)').toBe(0);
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

test('FLU-MOT-06b el segundo servicio queda fallido: sin máquina ni intervención, con quién se validó y la firma', async ({ page }) => {
  const s = leerSemilla();
  const orden = s.servicios.find((x) => x !== servicioTerminado)!;
  const paso = async (n: number, datos: Record<string, unknown> = {}, accion = '') => {
    const x = await (await page.request.post('/api/tecnicoReporte?accion=flujoPaso', { data: { id_orden: orden, paso: n, accion_paso: accion, datos } })).json();
    expect(x.success, `paso ${n}: ${x.msj ?? ''}`).toBe(true);
    return x;
  };
  const subir = async (tipo: string) => {
    const x = await (
      await page.request.post('/api/tecnicoReporte?accion=ajaxSubirFotoUnica', {
        multipart: { id_orden: String(orden), tipo_evidencia: tipo, numero_remision: s.remisiones[1], foto: { name: 'f.png', mimeType: 'image/png', buffer: fs.readFileSync(fotoDePrueba()) } }
      })
    ).json();
    expect(x.success, x.msj).toBe(true);
  };
  await paso(1, { ingreso_5_min: '0' });
  const x = await paso(2, {}, 'fallido');
  expect(x.ruta, 'la ruta del fallido no tiene máquina, fallas ni intervención').toEqual([1, 2, 3, 6, 8, 14, 15, 16, 17, 18, 19, 20]);
  await paso(3, { fallido_validado_con: 'ZZ QA Encargada', fallido_motivo: 'No tiene correo de autorización para el ingreso' });
  await paso(6, { numero_remision: s.remisiones[1] });
  const sinFoto = await (await page.request.post('/api/tecnicoReporte?accion=flujoPaso', { data: { id_orden: orden, paso: 8, datos: { id_estado_inicial: '1' } } })).json();
  expect(sinFoto.success, 'el estado inicial pide antes la foto del punto').toBe(false);
  await subir('antes');
  await paso(8, { id_estado_inicial: '1' });
  await subir('remision');
  await paso(14);
  await paso(15, { pendientes: 'Reprogramar con correo de autorización' });
  await paso(16, { id_modalidad: '1' });
  await paso(17, { soporte_remoto: 'ZZ QA Soporte' }, 'contesto');
  await paso(18, { id_calificacion: '1' });
  await paso(19, { administrador_punto: 'ZZ QA Encargada', firma: 'data:image/png;base64,' + fs.readFileSync(fotoDePrueba()).toString('base64') });
  const fin = await (await page.request.post('/api/tecnicoReporte?accion=flujoFinalizar', { form: { id_orden: orden, latitud: '10.9878', longitud: '-74.7889' } })).json();
  expect(fin.success, fin.msj).toBe(true);
  const o = await fila<any>('SELECT estado, id_tipo_mantenimiento, actividades_realizadas FROM ordenes_servicio WHERE id_ordenes_servicio = ?', [orden]);
  expect(o.estado).toBe(1);
  expect(o.id_tipo_mantenimiento, 'tipo «Fallido»').toBe(4);
  expect(o.actividades_realizadas).toContain('ZZ QA Encargada');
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
  const r = await (await api.get(`/api/tecnicoReporte?accion=flujo&orden=${otro}`)).json().catch(() => ({}));
  expect(JSON.stringify(r), 'no debe entregar los datos de una orden de otro técnico').not.toContain(`"id_ordenes_servicio":${otro}`);
  await api.dispose();
});
