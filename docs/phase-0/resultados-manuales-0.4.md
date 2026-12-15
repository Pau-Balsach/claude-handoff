# Resultados de las pruebas MANUALES de la tarea 0.4 (registro del 2026-12-06)

Este documento recoge **lo que informo el usuario** tras probar el build `v0.2.0` en Chrome y Firefox estable (Windows 11).
Las pruebas automaticas del desarrollador estan en `hito-0B-resultados-automaticos.md` y **no son equivalentes**: se ejecutaron en Linux, con navegador simulado o analisis estatico.

## 1. Lo que informo el usuario (textual en esencia)
- **Chrome:** todas las pruebas realizadas aparecen como PASS.
- **Firefox estable:** todas las pruebas realizadas han funcionado correctamente.
- La extension carga y funciona en ambos navegadores.
- El diagnostico y las comprobaciones de privacidad no han mostrado problemas.

## 2. Lo que NO informo (y por tanto no se registra como hecho)
- Que pruebas concretas se realizaron: la expresion "las pruebas realizadas" no permite saber si T01-T11 y P01 se hicieron todas.
- El estado individual de cada prueba (en Firefox no se uso la palabra PASS).
- Version exacta de Firefox estable (Chrome: se indico 158.0.8127.107 al inicio del proyecto; no se reconfirmo para estas pruebas).
- El JSON de diagnostico de cada navegador (tipo de background observado, `getBrowserInfo`, `showDirectoryPicker`, tabla de APIs, hash del ZIP).
- Resultado de T04 tras reinicio en Firefox (instalacion temporal), si hizo falta conceder el permiso de claude.ai a mano (T09) y si las pestanas de Red mostraron 0 peticiones (T10, T11).
- Zen: no se menciona; se considera **no probado**.

## 3. Niveles de evidencia usados en toda la documentacion
| Nivel | Significado | Cuenta como "verificado" |
|---|---|---|
| **A** | Verificado automaticamente por el desarrollador (pruebas, analisis estatico, lint). No es un navegador real | Solo para lo que prueba (logica, manifiestos) |
| **M** | Verificado manualmente por el usuario **con resultado explicito para esa prueba o afirmacion** | **Si** |
| **R** | Resultado manual informado de forma **global** ("todas las realizadas pasaron"), sin identificar la prueba | **No** individualmente: pendiente de confirmar por prueba |
| **P** | Pendiente o no informado | No |
| **X** | Fallo informado | No |

## 4. Registro por navegador
Leyenda de la columna "Prueba": las pruebas T01-T11 y P01 estan definidas en `protocolo-0.4.md`.

| Prueba | Chrome 158 (informado) | Firefox estable (informado) | Zen (experimental) |
|---|---|---|---|
| T01 Carga sin errores | R (y **M** para "carga y funciona") | R (y **M** para "carga y funciona") | P |
| T02 Icono abre diagnostico | R | R | P |
| T03 Pagina <-> background | R | R | P |
| T04 `storage.local` persiste | R | R *(detalle del reinicio pendiente)* | P |
| T05 SHA-256 | R | R | P |
| T06 Importacion de carpeta sintetica | **M ruta corta: PASS** / **X ruta larga: FAIL** (ver seccion 6) | **M ruta corta: PASS** / **X ruta larga: FAIL** (ver seccion 6) | P |
| T07 Descargas (hash) | R | R | P |
| T08 Tabla de APIs | R | R | P |
| T09 Script de contenido en claude.ai | R | R *(pendiente: permiso a mano?)* | P |
| T10 Cero red del background | R | R | P |
| T11 La importacion no transmite archivos | R | R | P |
| P01 Permisos = lista aprobada | R | R | P |
| Afirmacion: "la extension carga y funciona" | **M** | **M** | P |
| Afirmacion: "diagnostico y privacidad sin problemas" | R | R | P |

`R` en una celda significa: *si esa prueba se realizo, paso*. No significa que se haya realizado.

## 5. Como convertir R en M
Basta con confirmar por prueba (una tabla breve en el chat o el JSON de "Copiar al portapapeles" de cada navegador). Plantilla: `plantilla-resultados-0.4.md`.
Cuando llegue, se actualizaran este registro y `matriz-compatibilidad.md` y se reabrira la evaluacion del criterio de cierre.

## 6. Actualizacion v0.2.2: T06, rutas largas y Fase A (informado por el usuario)
Resultado explicito de T06 (nivel M, informado por el usuario; datos sinteticos):

| Navegador | Ruta corta | Ruta larga (264 caracteres el fichero afectado; carpeta de 132) |
|---|---|---|
| Chrome | PASS | **FAIL**: `NotFoundError` en `cli-1/subagents/sub-1.jsonl`; `notReadByUi` 3 en vez de 2 (error visible) |
| Firefox | PASS | **FAIL**: omision silenciosa, `totalFilesSeen` 8 en vez de 9 |

- **T06 sigue sin cerrar.** **R-RUTAS sigue critico y abierto** (`riesgo-rutas-largas.md`). Mecanismo **no demostrado**.
- Con ruta corta, ambos navegadores entregaron las carpetas ocultas `.claude/`: la duda de **P2 queda respondida para Chrome y Firefox en ruta corta** (no para ruta larga).
- **P11 (pendiente):** confirmar que la ruta larga de Firefox era exactamente la de Chrome.
- **Fase A:** plantilla de recuento ejecutada por el usuario en Windows PowerShell 5.1 (build 26100.10068): `archivos: 9 errores: 0`. Nivel **M**; no demuestra compatibilidad con PowerShell 7 ni otros entornos (`faseA-validacion-comando-recuento.md`).
- El resto de la tabla (T01-T05, T07-T11, P01) **no cambia**: siguen en R.

### Estado individual de los pendientes (P1-P11)
| ID | Estado real | Nota |
|---|---|---|
| P1 | **Abierto (parcial)** | Resultado explicito solo para T06; T01-T05, T07-T11 y P01 siguen en R (global) |
| P2 | **Respondida en ruta corta** (Chrome y Firefox: PASS); en ruta larga: FAIL | No equivale a cerrar T06 |
| P3 | Abierto | Sin dato nuevo sobre T04 en Firefox |
| P4 | Abierto | Sin dato nuevo sobre T09 en Firefox |
| P5 | Abierto (parcial) | Chrome 158.0.8127.107 indicado al inicio del proyecto, no reconfirmado; **Firefox sin registrar** |
| P6 | Abierto | Sin JSON de diagnostico |
| P7 | Abierto | Sin confirmacion explicita de T10/T11 |
| P8 | Abierto (opcional) | Zen no probado |
| P9 | **SATISFECHO** (actualizado v0.2.8): v0.2.7 en Windows PowerShell 5.1 con `npm ci`, `audit`, `check`, `build:ext`, `test:ext`, `lint:ext` y mutacion 18/18 en verde (cada comando por separado) | Antes: parcial en v0.2.3 (seccion 7). Ver seccion 8 |
| P10 | Programado | Auditoria de licencias (tarea 0.8) |
| **P11** | **Abierto (nuevo)** | Misma ruta larga en Firefox y Chrome |

## 7. Validacion de v0.2.3 (TAREA 5) informada por el usuario (8 dic 2026) - nivel M
Entorno: Windows. Resultados explicitos del usuario; no son una ejecucion independiente del desarrollador.

### 7.1 Automatica en Windows
| Comando | Resultado informado |
|---|---|
| `npm ci` | En verde |
| `npm run check` | En verde: 25 archivos, 413 pruebas y typecheck |
| `npm run test:ext` | En verde: 25 pruebas en `builds.test.ts` sobre `chrome-mv3` y `firefox-mv3` |
| `npm run lint:ext`, `npm audit`, `npm run check:all` completo | **No informados** |

### 7.2 Manual en navegador: recuento externo en T06
| Caso | Resultado informado |
|---|---|
| `9/0` | `info`; la interfaz aclara que la coincidencia no prueba lectura correcta |
| Discrepancia: 8 archivos entregados frente a `9/0` aplicados | FAIL automatico; un PASS manual posterior no lo oculta |
| Errores del comando > 0 (`9/1`) | `unverified` |
| Entradas invalidas o vacias | `unverified` |
| Privacidad | El recuento solo vive en memoria; no aparece en `storage` ni en el JSON publico |

No se informo: navegador/version concretos de cada caso (P5), si la discrepancia 8-vs-9 se obtuvo con la ruta larga real de Firefox (P11), ni la repeticion de T06 con ruta larga tras implementar las capas.


## 8. Validacion de v0.2.7 informada por el usuario (8 dic 2026) - nivel M
Entorno: Windows PowerShell 5.1. Resultados explicitos del usuario; no son una ejecucion independiente del desarrollador. Paquete verificado por SHA-256 (`CE7AF569383FC72EFCA97EA6269514819B0E992D7F43D1328849AE51FD6014CB`).

| Comando | Resultado informado |
|---|---|
| `npm ci` / `npm audit` | 476 paquetes; 0 vulnerabilidades |
| `npm run check` | Typecheck (raiz y `apps/extension`, WXT 0.21.5) en verde; 35 archivos / 498 pruebas |
| `npm run build:ext` | `chrome-mv3` 71,72 kB; `firefox-mv3` 71,91 kB |
| `npm run test:ext` | 2 archivos / 33 pruebas (`builds.test.ts`, `builds-privacy.test.ts`) |
| `npm run lint:ext` | 0 errores, 0 avisos, 0 notas |
| `node tools/mutation-6-2.mjs` | 18/18 (M1-M18); ficheros restaurados |

- **P9: satisfecho** para v0.2.7. Limite: `check:all` no se informo como comando unico; `env-report` no se informo.
- **Comprobacion manual en navegador (sobre v0.2.5, no v0.2.7):** `"sessionIds": []`; ruta en nota libre -> `"[ruta omitida]"` con aviso en `notes[]`. Navegador y version no indicados.
- **No cambia** el estado de T06 (sin cerrar), P1, P3-P7, P11 ni R-RUTAS. Los resultados de T01-T05, T07-T11 y P01 siguen en R (global).

## 9. Plantilla de cierre rellenada por el usuario (8 dic 2026) - v0.2.9
Transcripcion completa en `cierre-0B-respuestas-usuario.md`. `no hecho` = sin dato; no se infiere nada. Los niveles A/M/R/P/X de la seccion 3 no cambian de significado.

### 9.1 Navegadores (P5)
| | Chrome | Firefox |
|---|---|---|
| Version | **158.0.8127.108** (64 bits, Stable; el 6 dic constaba .107) | **Zen 1.25.1b (build 20261204042412); no es Firefox estable** |
| Instalacion | estable | temporal |

### 9.2 Estado por prueba
T01-T05, T07-T11, P01: **no hecho** en ambos (sin dato por prueba). T06 con ruta larga real y capas activas: **no hecho** en ambos (los datos de la seccion 2 de la plantilla, incluido R-RUTAS, quedaron en `no hecho`). P7: no hecho. P11: no se. P6: no. P3: no hecho. P4: no se.
**Las celdas R de la seccion 4 no cambian**: siguen siendo "informado globalmente el 6 dic" y **no cuentan como verificado**. Tampoco se degradan: la plantilla no dice que las pruebas no se hicieran, solo que no hay dato por prueba.
**Discrepancia no resuelta:** las pruebas del 6 dic constan como "Firefox estable" (sin version); la plantilla del 8 dic solo registra Zen. No se sabe en cual se hicieron. Se deja la columna "Firefox estable" de la seccion 4 tal como estaba y se anota la duda; Zen sigue sin validar nada por si mismo.

### 9.3 Estado individual de P1-P11 tras la plantilla
| ID | Estado | Nota |
|---|---|---|
| P1 | **Abierto** | Todo `no hecho`; solo T06 ruta corta/larga (6 dic) tiene resultado explicito |
| P2 | Respondida en ruta corta (6 dic) | Sin cambio |
| P3 | **Abierto** | `no hecho` |
| P4 | **Abierto** | `no se` |
| P5 | **Parcial** | Chrome 158.0.8127.108 registrada; Firefox estable sin version (solo Zen 1.25.1b, temporal) |
| P6 | Abierto | No se adjunto JSON |
| P7 | **Abierto** | `no hecho` |
| P8 | Abierto (opcional) | Zen aparece como navegador registrado, sin pruebas por prueba |
| P9 | Satisfecho (v0.2.7) | Sin cambio |
| P10 | Programado | Tarea 0.8 |
| P11 | **Abierto** | `no se` |

### 9.4 Aprobaciones expresas del usuario
Cierre de T06: **no**. Cierre de R-RUTAS: **no**. Hito 0-B segun la opcion 11 = B (cierre condicional): **si**. T06 y R-RUTAS siguen abiertos.
