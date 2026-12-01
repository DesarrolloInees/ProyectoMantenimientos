# Pruebas automatizadas — INEES Técnicos

Suite de pruebas de extremo a extremo con [Playwright](https://playwright.dev): API, permisos por rol, todas las
pantallas, adaptación a celular/tableta/escritorio, ingreso, descargas de Excel y PDF y los flujos de trabajo reales.
Qué se prueba y por qué: [PLAN-DE-PRUEBAS.md](PLAN-DE-PRUEBAS.md).

## Requisitos

- La plataforma corriendo (backend + frontend compilado), por defecto en `http://localhost:8081`.
- La base `inees_mantenimientos` accesible y la carpeta `bin` de MariaDB (para respaldar y restaurar).
- Node 22.12 o superior y Google Chrome instalado (no se descargan navegadores).

## Primera vez

```bat
cd nueva-plataforma\pruebas
npm install
copy .env.pruebas.ejemplo .env.pruebas
```

Edite `.env.pruebas`: URL, un administrador existente (`ADMIN_USUARIO` / `ADMIN_CLAVE`), datos de la base y `MARIADB_BIN`.

## Correr

| Comando | Qué hace | Toca datos |
| --- | --- | --- |
| `npm run pruebas:lectura` | Salud, API, permisos, pantallas, adaptación, ingreso, descargas | Solo crea los usuarios `zz_qa_*` y los quita al terminar |
| `npm run pruebas:escritura` | Todo lo anterior **más** los flujos (crear, editar, borrar, el día del motorizado) | Respalda la base, escribe y **restaura** al terminar |
| `npm run pruebas:flujos` | Solo los flujos de escritura | Igual que la anterior |
| `npm run reporte` | Abre el reporte HTML de la última corrida | — |
| `npm run restaurar` | Restaura a mano si una corrida de escritura se interrumpió | Restaura la base |

Correr un solo grupo: `npx playwright test --project=pantallas-motorizado`. Una sola prueba: `npx playwright test -g "FLU-MOT-04"`.

## Seguridad de los datos

- Las pruebas de escritura **solo corren contra localhost** (URL y base); contra cualquier otro servidor se niegan.
- Antes de escribir, la preparación hace `mariadb-dump` de la base y anota los archivos subidos que existen; al terminar
  restaura la base y borra solo los archivos nuevos. Si la corrida se corta, `npm run restaurar`.
- Los usuarios de prueba se llaman `zz_qa_*` y sus correos terminan en `@prueba.invalid` (dominio que no existe).
- No se llama a nada que envíe correos, mensajes de Telegram o use la IA; en local esas claves están vacías.
- No corra dos suites a la vez: cada una crea y quita los mismos usuarios de prueba.

## Resultados

- `reporte-html/`: reporte navegable con capturas, trazas y anotaciones de cada prueba fallida.
- `resultados/junit.xml` y `resultados/resultados.json`: para integración continua.
- Las anotaciones del reporte marcan lo que no es falla pero conviene revisar: escrituras que una pantalla intenta al
  abrir (se bloquean en modo lectura), diálogos, errores de consola y títulos que la pantalla cambia a propósito.

## Estructura

```
pruebas/
  playwright.config.ts      proyectos (grupos) y navegador
  global-setup.ts           respaldo, usuarios de prueba y sesiones por rol
  global-teardown.ts        restauración y limpieza
  soporte/                  entorno, base, inventario, respaldo, semilla, pantalla, interfaz
  pruebas/01…09-*.spec.ts   solo lectura
  pruebas/10…13-*.spec.ts   flujos de escritura
```

El inventario de lo que se prueba sale del propio proyecto: los endpoints de `documentacion/07-endpoints.md`, las
pantallas de `frontend/src/app/app.routes.ts` y los permisos de las tablas `rutas` y `rol_permisos`. Al agregar una
pantalla o un endpoint (y regenerar la documentación), las pruebas lo incluyen solas.
