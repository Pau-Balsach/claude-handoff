# Notas para el revisor de Firefox (AMO): compilar desde las fuentes

La extensión se compila con **WXT + Vite** (el código sale empaquetado y minificado), por eso se sube también el ZIP de fuentes.

## Entorno
- Sistema operativo: Ubuntu 24.04 (compilacion reproducible verificada: los ficheros salen identicos). Los tests tambien pasan en Windows 11.
- **Node.js 22.12 o superior** y npm 10 o superior.
- Sin acceso a Internet salvo para `npm ci` (solo descarga del registro oficial de npm las versiones fijadas en `package-lock.json`).

## Pasos
```bash
unzip claude-handoff-<version>-sources.zip -d src && cd src
npm ci
npm run build:ext
```
El resultado de Firefox queda en `apps/extension/builds/firefox-mv3/`. Debe coincidir **byte a byte** con el contenido del ZIP enviado (`claude-handoff-<version>-firefox.zip`).

Para regenerar los dos ZIP: `npm run zip:firefox` (en `apps/extension/builds/`).

## Avisos de npm audit (solo herramientas de desarrollo)
`npm audit` reporta 3 avisos moderados en `css-what`, dependencia de `web-ext` → `addons-linter` → `cheerio` → `css-select`. Son herramientas de **desarrollo** (validación y empaquetado); no se incluyen en la extensión (su código no aparece en `builds/`). La corrección automática (`npm audit fix --force`) instala `web-ext@5`, una versión anterior y con cambios incompatibles, por eso no se aplica.

## Qué hay dentro
- `apps/extension/` — la extensión (popup, página de diagnóstico, script de contenido, service worker).
- `packages/*` — lógica compartida (lectura de claude.ai, reconstrucción de archivos, exportación, enmascarado de secretos).
- `package-lock.json` — versiones exactas de todas las dependencias.

## Puntos de seguridad útiles para la revisión
- No hay código remoto ni `eval`. Política de contenido de las páginas de la extensión: `script-src 'self'; object-src 'self'; connect-src 'none'`.
- Única red: peticiones GET de solo lectura a `https://claude.ai`, hechas desde el script de contenido, con una lista cerrada de formas de URL (`apps/extension/src/lib/probe/probe-guard.ts`).
- Permisos: `storage` y acceso a `https://claude.ai/*`. Nada más.
- No se recopilan datos: `data_collection_permissions: { required: ["none"] }`.
