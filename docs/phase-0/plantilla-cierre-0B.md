# Plantilla de cierre del Hito 0-B (una pagina) - v0.2.8

Rellena lo que puedas y devuelvelo (pegado en el chat o como fichero). **No escribas rutas ni contenido de ficheros: solo longitudes, numeros y PASS/FAIL.** Lo que no hayas hecho, escribe `no hecho`; no se infiere nada.

## 1. Navegadores (P5)
| | Chrome | Firefox |
|---|---|---|
| Version exacta (`chrome://version` / `about:support`) | | |
| Tipo de instalacion (estable / temporal) | | |

## 2. T06 con ruta larga real (264 caracteres), capas ADR-0008 activas
Carpeta `tree` en su ubicacion original (ruta larga). Anota lo que muestra la pagina de diagnostico.
| Dato | Chrome | Firefox |
|---|---|---|
| Longitud de la ruta del fichero `cli-1/subagents/sub-1.jsonl` (P11: debe ser igual en ambos) | | |
| Longitud de la carpeta `tree` (era 132) | | |
| Ficheros vistos / esperados (9) | | |
| Aviso de ruta larga visible (si/no) | | |
| Error de lectura visible y su nombre (p. ej. `NotFoundError`) | | |
| Recuento externo introducido (archivos / errores) y estado (`unverified` / `count_matches` / `count_mismatch`) | | |
| Resultado automatico de T06 (PASS / FAIL / info) | | |
| **Veredicto manual** (PASS / FAIL) | | |

**R-RUTAS - se cumple "ningun navegador presenta una importacion incompleta como correcta"?** (si / no / no concluyente): ______
Si repites con ruta corta (por ejemplo `C:\ch`), anota tambien el resultado: Chrome ____ Firefox ____

## 3. Estado por prueba (P1) y red (P7)
`PASS` / `FAIL` / `no hecho`.
| Prueba | Chrome | Firefox | Prueba | Chrome | Firefox |
|---|---|---|---|---|---|
| T01 | | | T07 | | |
| T02 | | | T08 | | |
| T03 | | | T09 | | |
| T04 | | | T10 | | |
| T05 | | | T11 | | |
| T06 | (ver 2) | (ver 2) | P01 | | |

- **P7:** peticiones vistas en la pestana Red durante T10 y T11 (numero): Chrome ____ Firefox ____
- **P11 (resumen):** la ruta larga de Firefox era la misma que la de Chrome (misma longitud): si / no / no se
- **P6 (opcional):** adjunto el JSON de diagnostico de cada navegador: si / no

## 4. Firefox: T04 y T09 (P3, P4)
- **P3 - T04 tras recargar/reiniciar (instalacion temporal):** observado: ______ . Propuesta: `n/a` justificado / probar con Developer Edition o firma unlisted / otra: ______
- **P4 - T09:** ¿hizo falta conceder `claude.ai` a mano? si / no / no se

## 5. Decisiones (marca una opcion por fila)
| Seccion | Pregunta | Opciones | Tu eleccion |
|---|---|---|---|
| **14.1** | Cowork y Claude Code en el MVP | A) Ambos en el MVP por importacion manual (coherente con ADR-0005 y los parsers existentes). B) Claude Code en el MVP; Cowork a V1.1 (como el plan del Project). C) Ninguno en el MVP: solo Claude.ai web; ambos a una fase posterior | |
| **14.2** | ADR-0004 (fuente canonica de Cowork) | A) Mantener abierta hasta la tarea 0.6 con sesiones reales. B) Fijar ahora una fuente provisional (indica cual: `audit.jsonl` / transcript anidado) | |
| **14.3** | `MAX_READ_BYTES` = 5 MiB | A) Mantener el valor y documentarlo en un ADR, con `too_large` visible como informacion no recuperada. B) Hacerlo configurable con un tope (indica tope). C) Cambiar el valor fijo (indica valor) | |
| **15** | Fuente canonica de numeracion de fases | A) El plan del Project. B) La numeracion del repositorio (hito 0-x / tareas 0.x), con tabla de equivalencia. C) Una numeracion nueva unificada (a definir) | |
| **11** | Cierre del hito 0-B | A) Cierre definitivo sin condiciones (requiere secciones 1-4 completas y R-RUTAS cumplido). B) Cierre condicional: aprobado con evidencia global (R), riesgos abiertos para 0.5/0.6. C) Repetir las pruebas que faltan y reabrir el criterio | |

## 6. Aprobacion expresa (solo si procede)
- Apruebo el cierre de T06: si / no
- Apruebo el cierre de R-RUTAS: si / no
- Apruebo el hito 0-B segun la opcion de la fila 11: si / no
