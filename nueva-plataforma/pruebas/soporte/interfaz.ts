import fs from 'node:fs';
import zlib from 'node:zlib';
import { Page, expect } from '@playwright/test';
import { asegurarCarpeta, estado } from './entorno';

/**
 * Elige una opción en una lista con búsqueda (app-select-buscar). El botón muestra el texto de ayuda («- Seleccione … -»)
 * hasta que se elige algo. Sin `opcion`, toma la primera opción real.
 */
export async function elegir(page: Page, placeholder: string, opcion?: string | RegExp) {
  const boton = page.getByRole('button', { name: placeholder, exact: false }).first();
  await expect(boton).toBeEnabled();
  await boton.click();
  const panel = page.locator('.sb-panel').last();
  await expect(panel).toBeVisible();
  const items = panel.locator('li').filter({ hasNotText: placeholder }).filter({ hasNotText: 'No se encontraron resultados' });
  const item = opcion ? items.filter({ hasText: opcion }).first() : items.first();
  await expect(item).toBeVisible();
  const texto = (await item.innerText()).trim();
  await item.click();
  return texto;
}

/** Dibuja una firma en el lienzo de firma del cliente. */
export async function firmar(page: Page, selector = 'app-firma-canvas canvas') {
  const lienzo = page.locator(selector).first();
  await lienzo.scrollIntoViewIfNeeded();
  const c = (await lienzo.boundingBox())!;
  await page.mouse.move(c.x + c.width * 0.15, c.y + c.height * 0.6);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) await page.mouse.move(c.x + c.width * (0.15 + i * 0.06), c.y + c.height * (0.6 - Math.sin(i) * 0.25), { steps: 2 });
  await page.mouse.up();
}

/** Confirma un deslizador «Desliza para …» con el teclado (Enter), como permite el componente. */
export async function deslizarConTeclado(page: Page, texto: string | RegExp) {
  const pulgar = page.getByRole('button', { name: texto }).first();
  await pulgar.scrollIntoViewIfNeeded();
  await pulgar.focus();
  await page.keyboard.press('Enter');
}

/**
 * Arrastra el pulgar del deslizador hasta el final. En un contexto táctil lo hace con eventos de toque reales (como el
 * dedo o el modo dispositivo de Chrome): con el mouse no se detecta si el navegador cancela el gesto por touch-action.
 */
export async function deslizarConGesto(page: Page, texto: string | RegExp) {
  const pulgar = page.getByRole('button', { name: texto }).first();
  await pulgar.scrollIntoViewIfNeeded();
  const pista = pulgar.locator('xpath=..');
  const p = (await pulgar.boundingBox())!;
  const t = (await pista.boundingBox())!;
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
    const cdp = await page.context().newCDPSession(page);
    const y = p.y + p.height / 2;
    const x0 = p.x + p.width / 2;
    const x1 = t.x + t.width - p.width / 2;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y }] });
    for (let i = 1; i <= 12; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + ((x1 - x0) * i) / 12, y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await cdp.detach();
    return;
  }
  await page.mouse.move(p.x + p.width / 2, p.y + p.height / 2);
  await page.mouse.down();
  await page.mouse.move(t.x + t.width - p.width / 2, p.y + p.height / 2, { steps: 12 });
  await page.mouse.up();
}

/** Una foto PNG real (120×80, color sólido) para los formularios que exigen evidencia. Se genera una sola vez. */
export function fotoDePrueba(): string {
  const archivo = estado('foto-prueba.png');
  if (fs.existsSync(archivo)) return archivo;
  asegurarCarpeta(estado());
  const ancho = 120;
  const alto = 80;
  const fila = Buffer.alloc(1 + ancho * 3);
  for (let x = 0; x < ancho; x++) fila.set([11, 85, 145], 1 + x * 3); // azul de la nube
  const crudo = Buffer.concat(Array.from({ length: alto }, () => fila));
  const bloque = (tipo: string, datos: Buffer) => {
    const largo = Buffer.alloc(4);
    largo.writeUInt32BE(datos.length);
    const cuerpo = Buffer.concat([Buffer.from(tipo), datos]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(cuerpo) >>> 0);
    return Buffer.concat([largo, cuerpo, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(ancho, 0);
  ihdr.writeUInt32BE(alto, 4);
  ihdr.set([8, 2, 0, 0, 0], 8);
  fs.writeFileSync(
    archivo,
    Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), bloque('IHDR', ihdr), bloque('IDAT', zlib.deflateSync(crudo)), bloque('IEND', Buffer.alloc(0))])
  );
  return archivo;
}

/** Hora local HH:MM desplazada en minutos. */
export function horaMas(minutos: number) {
  const d = new Date(Date.now() + minutos * 60_000);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
