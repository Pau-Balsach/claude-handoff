# apps/extension - esqueleto MV3 (tarea 0.4)

Extension de **diagnostico**. No lee conversaciones ni datos de Claude, no usa la red y no sube nada.
Sirve para demostrar, con datos sinteticos, que el nucleo funciona dentro de Chrome y Firefox.

## Compilar (cualquier SO, Node >= 22.12)
```powershell
# desde la raiz del repositorio
npm ci
npm run build:ext        # genera apps/extension/builds/chrome-mv3 y apps/extension/builds/firefox-mv3
npm run check:all        # typecheck + pruebas + build + pruebas de build + web-ext lint + npm audit
```
Los builds ya compilados viajan en el ZIP de la entrega (mismas rutas). Aun asi, recompila si puedes.

## Instalar a mano
Ver `docs/phase-0/protocolo-0.4.md` (Chrome, Firefox estable en perfil aparte y Zen experimental).

## Estructura
```
wxt.config.ts                 manifiesto por navegador, permisos aprobados y CSP
src/entrypoints/background.ts  pings, SHA-256 de prueba, contador de arranques (sin red)
src/entrypoints/content.ts     ping en https://claude.ai/* (solo origin + readyState; no lee la pagina)
src/entrypoints/diagnostics/   pagina con permisos, pruebas T01-T11 y informe JSON
src/lib/                       logica pura (permisos, importacion, APIs, guardas de red, ZIP de prueba)
test/unit, test/dom, test/build  pruebas (los de build requieren `npm run build:ext`)
```
## Alternativa documentada: Vite manual
Si WXT (0.21.x, aun sin 1.0) diera problemas, ver `docs/decisions/0006-wxt-y-alternativa-vite.md`.
