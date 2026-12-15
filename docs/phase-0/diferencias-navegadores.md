# Diferencias Chrome / Firefox / Zen (tarea 0.4)

**Todo lo de esta tabla es "esperado segun documentacion o inspeccion del build" salvo que la columna diga VERIFICADO con su ID de prueba.**
Estado actual (2026-12-06): el usuario informo que la extension **carga y funciona en Chrome y Firefox estable** (nivel M, global). **Ninguna celda concreta de esta tabla esta aun observada** porque falta el detalle por prueba y el JSON de diagnostico (ver `resultados-manuales-0.4.md` y `matriz-compatibilidad.md`). Zen no equivale a Firefox. **Actualizacion v0.2.9 (8 dic 2026):** la plantilla de cierre registra **Zen 1.25.1b (instalacion temporal)** como unico navegador de la familia Firefox con version, y Chrome 158.0.8127.108; **todas las pruebas por navegador constan `no hecho`**, asi que ninguna celda pasa a observada.

| Aspecto | Chrome 158 | Firefox estable | Zen (experimental) | Fuente / estado |
|---|---|---|---|---|
| Clave de background en el manifiesto | `background.service_worker` | `background.scripts` (event page) | como Firefox (esperado) | Inspeccion del build (hecho) y documentacion MDN/WXT |
| Ciclo de vida del background | Service worker: se suspende por inactividad y se reactiva con eventos | Event page: tambien no persistente, mecanismo distinto | como Firefox (esperado) | Documentacion; **T03 pendiente** |
| Listeners del background | Deben registrarse de forma sincrona | Igual | Igual | Implementado asi; T03 |
| Conceder `https://claude.ai/*` | Se concede al instalar | En MV3 puede requerir concederlo a mano | Desconocido | Documentacion (wiki de una extension MV3); **T09/P01 pendientes** |
| ID de extension | Lo asigna Chrome (ruta/clave) | `browser_specific_settings.gecko.id` = `claude-handoff-export@handoff-ext.example` (desde v0.3.12; antes `claude-handoff@localhost`) | mismo ID | Manifiesto (hecho) |
| `data_collection_permissions` | No aplica | `required: ["none"]`; `web-ext lint` exige Firefox para Android >= 142 (ya declarado) | Desconocido | Lint (hecho); minimo desktop 140.0 declarado, **sin verificar en ejecucion** |
| Instalacion manual | Cargar descomprimida (persistente) | Complemento temporal en `about:debugging` (se quita al cerrar) | como Firefox (esperado) | Documentacion; T01/T04 |
| Persistencia de `storage.local` tras reinicio | Esperada | Dudosa con instalacion temporal | Desconocido | **T04 pendiente** |
| `showDirectoryPicker` | Presente (esperado) | Ausente segun web.dev (puede estar desactualizado) | Desconocido | **T08 pendiente**. El MVP no depende de el: usa `webkitdirectory` |
| `<input webkitdirectory>` | Soportado | Soportado | Soportado (esperado) | **Observado (M, ruta corta, T06 con fixture sintetico):** entrega ficheros y carpetas ocultos en Chrome y Firefox. Zen: pendiente. Con ruta larga: ver la fila siguiente |
| Ruta larga (264 caracteres) en `webkitdirectory` (Windows) | **Observado (M): FAIL con error visible** (`NotFoundError`; `notReadByUi` 3 en vez de 2) | **Observado (M): FAIL con omision SILENCIOSA** (`totalFilesSeen` 8 en vez de 9) | Desconocido | `riesgo-rutas-largas.md`. Mecanismo **no demostrado**; misma ruta en ambos navegadores **sin confirmar (P11)** |
| DevTools del background | Enlace "service worker" en `chrome://extensions` | "Inspeccionar" en `about:debugging` | como Firefox (si existe) | T10 |
| `runtime.getBrowserInfo` | No existe | Existe | Puede decir "Zen" o "Firefox" (**dato clave**) | T08/JSON de diagnostico |
| Espacio de nombres `browser` | WXT lo unifica | Nativo | Nativo (esperado) | Implementacion con `wxt/browser` |
| Conector nativo (fase 6) | `allowed_origins` | `allowed_extensions` | Desconocido | Del plan; **no verificado**, fuera de 0.4 |
| JavaScript de la extension | Identico (comprobado: mismos hashes en ambos builds) | Identico | Identico | Prueba de build (hecho) |

Regla del proyecto: no se declara compatible un navegador hasta que exista su prueba. Los resultados de Zen se registran aparte.

**Nota v0.3.3:** Firefox estable **162.0 (64-bit)** valido la sonda 0.5 (0.5-M6 / P4, informe `ok`; informado por el usuario). Las filas de arriba no se actualizan por ello: la ruta larga (264) se da por cerrada segun el usuario (`riesgo-rutas-largas.md` seccion 10) y el resto sigue como estaba. Zen sigue sin validar Firefox.
