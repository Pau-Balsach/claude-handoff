# export

Fase 2 (basica): convierte un `ParseResult` del esquema neutral en un **paquete de ficheros de texto** (en memoria; no escribe en disco, no usa red ni `storage`):

| Fichero | Contenido |
|---|---|
| `HISTORIAL_COMPLETO.md` / `.txt` | Transcripcion de la rama activa + TODOS los mensajes fuera de ella (nunca se descartan) + eventos sin resultado + avisos |
| `conversation/messages.jsonl` | Todos los mensajes normalizados (uno por linea), con `onActivePath` |
| `conversation/branches.json` | Rama activa, estado de resolucion, evidencia y puntos de bifurcacion (incluida la raiz) |
| `conversation/tool-events.jsonl` | Llamadas a herramientas y sus resultados |
| `conversation/source-original.json` | Registros originales (`raw`) y campos de nivel superior no modelados |
| `export-manifest.json` | Solo numeros y codigos cerrados: recuentos, avisos por codigo, redaccion por categoria, lo no recuperado, hash de cada fichero |
| `hashes.sha256` | `sha256  ruta` de todos los ficheros |

Reglas: determinista (mismo `ParseResult` -> mismos bytes), secretos redactados por defecto en la COPIA exportada (`@claude-handoff/secrets`), el manifiesto no lleva contenido, lo no recuperado se declara (adjuntos no descargados, herramientas sin resultado, rama activa sin resolver) y nada se inventa. Fuera de alcance aqui: `CONTINUAR.md` (Fase 6), ZIP, descarga de adjuntos/artefactos, motor de versiones.

## Novedades v0.3.3
- `ExportOptions.extraFiles`: ficheros adicionales (p. ej. `CONTINUAR.md` de `@claude-handoff/handoff`); entran en `export-manifest.json` (`counts.additionalFiles` y `files`) y en `hashes.sha256`, y se redactan en la copia si `redact` esta activo. Rutas validadas (`isValidExtraPath`; maximo 2048); un fallo es `ExportError('invalid_extra_file')` sin eco de la ruta.
- `ExportOptions.notRecovered`: codigos adicionales **de lista cerrada** (`NOT_RECOVERED_CODES`); texto libre -> `ExportError('invalid_not_recovered_code')`. El manifiesto los une a los propios, sin duplicados y en orden canonico.
- `verifyHashes` devuelve tambien `unlisted` (ficheros del paquete que `hashes.sha256` no cubre) y `ok` exige que este vacio.
