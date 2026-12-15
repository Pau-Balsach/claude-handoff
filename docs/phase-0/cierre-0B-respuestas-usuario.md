# Respuestas del usuario a la plantilla de cierre del Hito 0-B (8 dic 2026)

Transcripcion de lo que el usuario informo al rellenar `plantilla-cierre-0B.md` (v0.2.8). Nivel **M** solo para lo que consta de forma explicita. Regla de la plantilla: `no hecho` = no hay dato; **no se infiere nada**. No contiene rutas ni contenido de ficheros.
No es una ejecucion del desarrollador. La plantilla en blanco se conserva sin cambios en `plantilla-cierre-0B.md`.

## 1. Navegadores (P5)
| | Chrome | Firefox |
|---|---|---|
| Version exacta | 158.0.8127.108 (64 bits, Stable) | **Zen 1.25.1b (build 20261204042412) - no Firefox estable** |
| Tipo de instalacion | estable | temporal |

## 2. T06 con ruta larga real (264 caracteres), capas ADR-0008 activas
Todos los datos de esta seccion constan como **`no hecho`** en Chrome y en Firefox (Zen): longitud de la ruta de `cli-1/subagents/sub-1.jsonl` (P11), longitud de la carpeta `tree`, ficheros vistos/esperados (9), aviso de ruta larga, error de lectura visible, recuento externo y su estado, resultado automatico de T06 y veredicto manual.
- **R-RUTAS (se cumple "ningun navegador presenta una importacion incompleta como correcta"?):** `no hecho` (sin respuesta si/no/no concluyente).
- Repeticion con ruta corta (por ejemplo `C:\ch`): Chrome `no hecho`, Firefox `no hecho`.

## 3. Estado por prueba (P1) y red (P7)
T01, T02, T03, T04, T05, T07, T08, T09, T10, T11 y P01: **`no hecho`** en Chrome y en Firefox (Zen). T06: ver seccion 2 (`no hecho`).
- **P7** (peticiones en la pestana Red durante T10 y T11): Chrome `no hecho`; Firefox `no hecho`.
- **P11** (misma longitud de ruta larga en Firefox que en Chrome): `no se`.
- **P6** (JSON de diagnostico de cada navegador adjunto): `no`.

## 4. Firefox: T04 y T09 (P3, P4)
- **P3** (T04 tras recargar/reiniciar, instalacion temporal): observado `no hecho`; propuesta `no hecho`.
- **P4** (T09: hizo falta conceder `claude.ai` a mano): `no se`.

## 5. Decisiones
| Seccion | Pregunta | Eleccion |
|---|---|---|
| 14.1 | Cowork y Claude Code en el MVP | **A** (ambos en el MVP por importacion manual) |
| 14.2 | ADR-0004 (fuente canonica de Cowork) | **A** (mantener abierta hasta la tarea 0.6 con sesiones reales) |
| 14.3 | `MAX_READ_BYTES` = 5 MiB | **A** (mantener el valor y documentarlo en un ADR; `too_large` visible como informacion no recuperada) |
| 15 | Fuente canonica de numeracion de fases | **B** (numeracion del repositorio, con tabla de equivalencia) |
| 11 | Cierre del hito 0-B | **B** (cierre condicional: aprobado con evidencia global (R), riesgos abiertos para 0.5/0.6) |

## 6. Aprobacion expresa
- Apruebo el cierre de T06: **no**
- Apruebo el cierre de R-RUTAS: **no**
- Apruebo el hito 0-B segun la opcion de la fila 11: **si**
