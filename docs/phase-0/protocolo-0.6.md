# Protocolo de la tarea 0.6 (borrador, v0.3.3): sesiones reales, ADR-0004 y MAX_READ_BYTES

Estado: **borrador; la tarea 0.6 no esta iniciada ni cerrada y esta BLOQUEADA por falta de datos** (ver "Estado v0.3.3"). Solo se ha preparado instrumentacion. Nada de esto se ha ejecutado contra datos reales.

## Objetivo
Obtener **numeros** (no contenido) de sesiones reales para (a) decidir el valor de `MAX_READ_BYTES` (hoy 5 MiB, ADR-0009, provisional) y (b) cerrar la fuente canonica de Cowork (ADR-0004).

## Instrumentacion disponible
`node tools/measure-sessions.mjs <directorio>` recorre `<directorio>` (solo lectura, sin seguir enlaces simbolicos) y escribe SOLO: numero de `.jsonl`, bytes totales, maximo, mediana y p95, cuantos superan `MAX_READ_BYTES`, lineas totales, longitud de la linea mas larga, profundidad maxima, longitud de la ruta mas larga (un numero) y contadores de omitidos. **Nunca** nombres, rutas, contenido ni UUID (pruebas con canario en `tests/measure-sessions.test.ts`; mutacion M40).

## Procedimiento (manual, tuyo)
1. Ejecutar la herramienta sobre la carpeta de sesiones de Claude Code (por defecto `~/.claude/projects/`; `CLAUDE_CONFIG_DIR` puede cambiarla) y, aparte, sobre la carpeta de Cowork **si existe**.
2. Pegar la salida tal cual (son numeros).
3. Anotar (sin contenido): sistema operativo, version de Claude Code/Cowork, y si alguna sesion es la mas grande que recuerdas.

## Que se decide con ello
- Si `sobre_MAX_READ_BYTES > 0` en sesiones reales: subir el limite, leer por bloques o declarar la omision. **No se cambia el limite sin datos.**
- `linea_mas_larga_chars` dimensiona el limite por linea del parser JSONL.
- ADR-0004: la existencia y la estructura de las sesiones de Cowork. Si no existen en disco, la fuente canonica no se puede cerrar con esta herramienta.

## No incluido
Lectura de contenido, exportacion de sesiones, conector nativo (Fase 5), `webRequest`, `nativeMessaging`. Los permisos y la CSP de la extension no cambian.

## Estado v0.3.3 (2026-12-09, informado por el usuario)
- En el Windows PowerShell 5.1 del usuario **no hay carpetas locales con sesiones `.jsonl` de Claude Code ni de Cowork** (`False` para ambas). El paso 1 del procedimiento **no se puede ejecutar alli**: la herramienta no tiene entrada y **no se obtuvo ninguna medida**. Esto no es un resultado "0 bytes": es **ausencia de datos**.
- **ADR-0004** y **`MAX_READ_BYTES`** (5 MiB, ADR-0009) siguen **abiertos**. No se fija ninguna fuente canonica provisional ni se cambia el limite.
- Para desbloquear 0.6 hace falta UNA de estas entradas (decision del usuario): (a) ejecutar `node tools/measure-sessions.mjs <directorio>` en otro equipo o ruta donde existan sesiones (incluida `CLAUDE_CONFIG_DIR`), pegando solo los numeros; (b) aportar sesiones reales anonimizadas por el usuario; (c) aceptar formalmente cerrar 0.6 sin datos y mantener el limite y la no-deduplicacion como provisionales (queda como riesgo documentado, no como cierre).
- Hasta entonces, el exportador local (v0.3.3) solo se ha probado con fixtures **sinteticos**; no hay evidencia de su comportamiento con sesiones reales ni con su tamano.
- No cambia nada de lo no incluido: sin `webRequest`, sin `nativeMessaging`; permisos y CSP identicos.
