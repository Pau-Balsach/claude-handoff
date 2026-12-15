# ADR-0006 WXT 0.21.5 como base; Vite manual como alternativa documentada
Estado: aceptada (aprobacion del usuario, 2026-12-06).

**Decision.** WXT 0.21.5 (aun < 1.0) con `web-ext` para lint. Un codigo, un manifiesto por navegador generado en el build.
**Por que.** Genera `background.service_worker` (Chrome) y `background.scripts` (Firefox) desde un mismo `defineBackground`, valida
entrypoints y empaqueta con Vite 8. Verificado en 0.4: ambos builds compilan, JS identico en ambos, `web-ext lint` sin avisos.
**Riesgo.** API pre-1.0 puede cambiar. Mitigacion: version fijada por el lock; el codigo de negocio vive en `src/lib` y `packages/*`, sin depender de WXT.
**Alternativa documentada (Vite manual).** Si WXT bloquea el proyecto:
1. `vite build` con tres entradas (background, content, diagnostics) en formato ES/IIFE segun navegador.
2. Dos plantillas `manifest.chrome.json` y `manifest.firefox.json` con las mismas claves que hoy genera WXT (ver `builds/*/manifest.json`).
3. Copiar `diagnostics.html`; reutilizar `src/lib` y `src/entrypoints/*` cambiando solo las importaciones de `wxt/*` por `globalThis.browser ?? globalThis.chrome`.
No implementada: se activara solo si hace falta.

**Dependencias de desarrollo nuevas en 0.4 (para la auditoria de licencias 0.8):** wxt, web-ext, @types/chrome, @types/firefox-webext-browser, jsdom (+ transitivas).
**`web-ext` fijada en 10.8.0.** A 2026-12-06, 10.9.0 arrastra `multimatch@8` -> `minimatch` con 2 avisos moderados de `npm audit` (solo herramienta de desarrollo). Con 10.8.0: 0 vulnerabilidades. Revisar al subir.
**Leccion del desarrollo.** Un `package-lock.json` generado tras fijar la version en caliente dejo el arbol sin `minimatch` y `web-ext lint` fallaba. Regenerar el lock con instalacion limpia lo corrigio; `npm ci` en la entrega parte de ese lock limpio.
