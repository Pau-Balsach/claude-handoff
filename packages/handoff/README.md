# handoff

Fase 2 (basica, v0.3.3): genera `CONTINUAR.md` y `PROMPT_CONTINUACION.txt` a partir de un `ParseResult` y del manifiesto del exportador, y los incluye en el paquete (`buildHandoffPackage`).

**Regla de privacidad (comprobada con canarios y con una guarda en tiempo de ejecucion):** los dos ficheros contienen SOLO numeros, estados y codigos cerrados. Nunca contenido de mensajes, titulos, nombres de archivo o de herramienta, rutas, UUID, ids ni secretos. Lo que no se puede deducir sin contenido (objetivo, decisiones, arquitectura, tareas pendientes, version final por nombre) se declara **NO DETERMINADO** y se remite a `HISTORIAL_COMPLETO.md`; nada se inventa.

| Funcion | Que hace |
|---|---|
| `buildHandoff(parse, manifest, opts?)` | Devuelve `{ files: { 'CONTINUAR.md', 'PROMPT_CONTINUACION.txt' }, state }`. Puro y determinista. |
| `buildHandoffPackage(parse, opts?)` | Exporta, genera el handoff y reanaliza versiones de archivos (`file-engine` + `version-engine`; `opts.versionSignals` y `opts.cwd` opcionales) y reexporta con los dos ficheros como adicionales (entran en `export-manifest.json` y `hashes.sha256`). |
| `findUnsafeCategories(text)` | Guarda: `uuid`, `windows_path`, `unc_path`, `unix_path`, `secret`. Si algo sale, `HandoffError('unsafe_output')` (el mensaje es solo el codigo). |

Fuera de alcance: resumen semantico del proyecto, identificar archivos por nombre en `CONTINUAR.md` (solo recuentos), agrupacion por similitud, adaptador de destino, descarga de adjuntos.

Seccion 5 de `CONTINUAR.md`: recuentos de versiones actual (INFERIDA) y final (solo con senal explicita; si no, no determinada), ambiguas y archivos a revisar. Sin rutas ni nombres.
