# Hito 0-B - resultados AUTOMATICOS de la tarea 0.4 (v0.2.0, 2026-12-06)

Ejecutados por el desarrollador en Linux (Node 22.23.5, npm 10.9.9). **No sustituyen a las pruebas en navegador (T01-T11).**
Herramientas: wxt 0.21.5, web-ext 10.8.0 (fijada, ver ADR-0006), vite 8.4.1, vitest 5.1.2, jsdom 31.0.1, typescript 5.9.3.

| ID | Criterio | Resultado | Evidencia |
|---|---|---|---|
| A1 | `npm run check` (typecheck + pruebas) | **Cumplido**: 9 archivos, **133 pruebas** (88 previas + 9 de `isSensitivePath` + 29 de logica de la extension + 7 de humo de la pagina) | `npm run check` |
| A2 | Se generan los dos builds | **Cumplido** | `builds/chrome-mv3` (50 129 B), `builds/firefox-mv3` (50 324 B) |
| A3 | Manifiestos: MV3, claves por navegador, permisos exactos, sin eval ni remoto | **Cumplido** | `test/build/builds.test.ts` (25 pruebas, incluye A3, A5 y A7) |
| A4 | `web-ext lint` del build de Firefox sin errores | **Cumplido**: 0 errores, 0 avisos, 0 notices (un aviso inicial sobre Android >= 142 se corrigio) | `npm run lint:ext` |
| A5 | Comprobacion estatica de red | **Cumplido, con limitacion**: sin XHR/WebSocket/EventSource/sendBeacon/eval; `fetch` solo en la pagina de diagnostico y solo con `data:`; sin URLs http(s) salvo `claude.ai` y espacios de nombres W3C | Es una busqueda de texto: no detecta codigo ofuscado ni dinamico. **No es garantia.** |
| A6 | `npm audit` | **Cumplido**: 0 vulnerabilidades. Con `web-ext` 10.9.0 aparecian 3 moderadas (minimatch via multimatch) | `npm audit` |
| A7 | (anadido) La CSP bloquea conexiones; importacion sin salida | **Cumplido en lo automatico**: `connect-src 'none'` en ambos manifiestos; la importacion no tiene ruta de salida y no lee sensibles (con espias); la sonda solo usa `data:`. Falta **T11** en navegador real | `builds.test.ts`, `import-flow.test.ts`, `diagnostics-smoke.test.ts` |

## Hallazgos durante el desarrollo
1. Las pruebas detectaron un fallo propio: el origen de URLs `chrome-extension://` salia `null` en el motor de pruebas; ahora se calcula con protocolo y host.
2. `web-ext lint` fallo una vez por un lock corrupto al fijar la version en caliente; se regenero con instalacion limpia.
3. El hash del ZIP de prueba no depende de la zona horaria (UTC, Madrid, Los Angeles, Tokio): `bd77c802...b7245`.

## Lo NO verificado (pendiente de tus pruebas)
- Que la extension cargue y funcione en Chrome, Firefox estable y Zen (T01-T11, P01).
- Que `fetch('data:')` sea bloqueado por `connect-src 'none'` en cada navegador (si no, T11 fallara y lo sabremos).
- Comportamiento de permisos de host en Firefox, suspension del background, persistencia de `storage.local` tras reinicio en instalacion temporal.
- La prueba de humo usa un DOM y un `browser` simulados: detecta errores groseros, no comportamiento real.

## Reverificacion en v0.2.2 (2026-12-06, Linux, Node 22.23.5, npm 10.9.9)
El codigo, las pruebas, los builds y los fixtures de v0.2.2 son identicos a v0.2.1/v0.2.0 (solo cambian documentos y metadatos de version). Resultado de `npm ci` y `npm run check:all` sobre el arbol de v0.2.2: 9 archivos y **133 pruebas** superadas; **25** pruebas de build superadas; `web-ext lint` 0 errores, 0 avisos, 0 notices; `npm audit` 0 vulnerabilidades. El detalle de la verificacion de la entrega (hashes, `diff -rq`, extraccion) esta en el informe de entrega.

## Limite que el resultado automatico NO cubre (v0.2.2)
Ninguna de estas pruebas detecto el fallo de rutas largas en T06 (R-RUTAS): usan ficheros de disco en Linux y un DOM simulado, no el selector de carpetas de un navegador en Windows. **Un resultado automatico en verde no sustituye a T06 en navegador, y un PASS manual nunca debe ocultar un FAIL automatico (ni al reves).** Fase A (comando de recuento): ejecutada por el usuario (nivel M), no por el desarrollador.
