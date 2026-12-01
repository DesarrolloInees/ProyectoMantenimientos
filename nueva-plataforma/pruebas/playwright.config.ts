import { defineConfig, devices } from '@playwright/test';
import { ENTORNO } from './soporte/entorno';
import { sesionDe } from './soporte/roles';

/**
 * Suite de pruebas de INEES Técnicos. Ver PLAN-DE-PRUEBAS.md (qué se prueba y por qué) y README.md (cómo correrla).
 *
 * Proyectos de solo lectura: salud, api, permisos, pantallas-oficina, pantallas-motorizado, adaptable, acceso.
 * Proyecto de escritura: flujos (solo con PRUEBAS_ESCRITURA=1, contra localhost; la base se respalda y se restaura).
 */
const navegador = {
  launchOptions: { executablePath: ENTORNO.chrome },
  locale: 'es-CO',
  timezoneId: 'America/Bogota'
};

const escritorio = { ...devices['Desktop Chrome'], ...navegador, viewport: { width: 1440, height: 900 } };
const celular = {
  ...navegador,
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  permissions: ['geolocation'],
  geolocation: { latitude: 10.9878, longitude: -74.7889 }, // Barranquilla
  userAgent: devices['Pixel 7'].userAgent
};

export default defineConfig({
  testDir: './pruebas',
  outputDir: './resultados/artefactos',
  globalSetup: './global-setup.ts',
  globalTeardown: './global-teardown.ts',
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: 0,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'reporte-html', open: 'never' }],
    ['junit', { outputFile: 'resultados/junit.xml' }],
    ['json', { outputFile: 'resultados/resultados.json' }]
  ],
  use: {
    baseURL: ENTORNO.baseUrl,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    actionTimeout: 15_000,
    navigationTimeout: 45_000,
    ignoreHTTPSErrors: true
  },
  projects: [
    { name: 'salud', testMatch: /01-salud\.spec\.ts/, use: escritorio },
    { name: 'api', testMatch: /02-api\.spec\.ts/, use: { ...escritorio, storageState: sesionDe('admin') } },
    { name: 'permisos', testMatch: /03-permisos\.spec\.ts/, use: escritorio },
    { name: 'pantallas-oficina', testMatch: /04-pantallas-oficina\.spec\.ts/, use: escritorio },
    { name: 'pantallas-motorizado', testMatch: /05-pantallas-motorizado\.spec\.ts/, use: { ...celular, storageState: sesionDe('tecnico') } },
    { name: 'adaptable', testMatch: /06-adaptable\.spec\.ts/, use: escritorio },
    { name: 'acceso', testMatch: /07-acceso\.spec\.ts/, use: escritorio },
    { name: 'descargas', testMatch: /08-descargas\.spec\.ts/, use: { ...escritorio, storageState: sesionDe('admin') } },
    { name: 'sin-parametros', testMatch: /09-sin-parametros.spec.ts/, use: escritorio },
    {
      name: 'flujos',
      testMatch: /1\d-.*\.spec\.ts/,
      fullyParallel: false,
      use: escritorio
    }
  ]
});
