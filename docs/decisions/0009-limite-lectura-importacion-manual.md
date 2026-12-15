# ADR-0009 Limite de lectura de la importacion manual (`MAX_READ_BYTES` = 5 MiB)

Estado: **aceptada** (decision 14.3 = A del usuario, plantilla de cierre del 8 dic 2026; registrada en v0.2.9). **Sin cambio de codigo.**

## Decision
- Se **mantiene** `MAX_READ_BYTES = 5 * 1024 * 1024` en `apps/extension/src/lib/folder-import.ts`. No se hace configurable ni se cambia el valor.
- Un fichero mayor no se lee (ni `text()` ni `arrayBuffer()`): se importa solo con su ruta y se anota como `too_large`.

## Como se informa (segun lectura del codigo; no ejecutado en navegador para este ADR)
- El ledger cuenta `too_large` y la linea de ledger muestra "demasiado grandes N" dentro del invariante vistos = leidos + sensibles omitidos + demasiado grandes + errores de lectura.
- El veredicto automatico fino es `incomplete` (estado `info`) cuando hay ficheros `too_large` y no hay un `fail` de mayor prioridad; el texto de resumen dice "Lectura incompleta por archivos demasiado grandes".
- **Regla de interpretacion:** un fichero `too_large` es **informacion no recuperada** por la importacion manual, aunque aparezca listado. La importacion no debe presentarse como completa.

## Limites y pendiente
- **No comprobado con sesiones reales:** solo se han usado fixtures sinteticos. Si ficheros reales de Claude Code o Cowork superan 5 MiB, esos ficheros quedaran sin leer. Se medira con sesiones reales anonimizadas en la tarea 0.6.
- Cambiar el valor o hacerlo configurable con tope (opciones B y C de la plantilla) requiere decision expresa; se reevaluara si 0.6 encuentra ficheros reales por encima del limite.
- Relacionada con ADR-0008 y con `hito-0B-informe-cierre.md` seccion 14.3.

**Nota v0.3.3 (9 dic 2026):** `MAX_READ_BYTES` se mantiene en 5 MiB. Sigue **sin medirse**: en el Windows del usuario no hay sesiones `.jsonl` locales de Claude Code ni de Cowork, de modo que `tools/measure-sessions.mjs` no tuvo entrada (ausencia de datos, no un resultado). El exportador local declara con el codigo cerrado `files_too_large` lo que supere el limite (informacion NO recuperada).
