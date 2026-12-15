# R-RUTAS - Registro de progreso

Archivo de referencia para continuar R-RUTAS en conversaciones nuevas. Se actualiza al terminar CADA tarea. No se sobrescriben entregas anteriores.

- Estado de R-RUTAS: **CRITICO - ABIERTO** (tres capas implementadas; falta repetir T06 con ruta larga real, seccion 18.3)
- Estado de T06: **sin cerrar**
- Estado del hito 0-B: **APROBADO CONDICIONALMENTE (v0.2.9, opcion B; seccion 23)** - T06 y R-RUTAS siguen abiertos
- Ultima tarea completada: **TAREA 4B** (integracion de veredictos T06; implementada en copia de trabajo Linux)
- **TAREA 2-CORRECCION: implementada y probada en Linux; CAUSA RAIZ NO DEMOSTRADA; validacion manual en Windows PENDIENTE** (seccion 12)
- Tarea 1: implementada y validada sobre rev2 en Windows (seccion 10)
- **TAREA 3 (ImportLedger): implementada y probada en Linux** (seccion 13); validacion manual en Windows pendiente
- TAREA 4A (motor de resultados): **completada y validada** (seccion 14)
- TAREA 4B (integracion UI T06): **implementada en copia de trabajo** (seccion 15); validacion manual Windows pendiente
- TAREA 4B.1 (cierre de integracion, restauracion y cobertura T06): **parche preparado, pendiente de validacion del usuario** (seccion 16)
- TAREA 4B.1: pruebas corregidas y `npm run check` en verde en Linux (seccion 17.1); validacion manual Windows pendiente
- TAREA 5 (recuento externo e interfaz): **CERRADA** en v0.2.4 (secciones 17 y 18): validada automatica en Windows y manualmente en la UI (nivel M); comando de la fase A = **NO RECUPERADO**; recuento externo **no se exporta** (decision firme)
- TAREA 6 (privacidad de las salidas publicas): **definida (seccion 18.4); paso 6.1 implementado en v0.2.4 (Linux); validacion en Windows pendiente**
- **TAREA 6.2 (auditoria de salidas publicas): v0.2.5 validada en Windows (automatica + comprobacion manual); decisiones D1-D4 CERRADAS y aplicadas en v0.2.6 (validada por ti en Windows); D5 aprobada y aplicada en v0.2.7 (Linux; Windows pendiente)** (secciones 19-21). **6.3**: `threat-model.md` **APROBADO y vigente** (8 dic 2026).
- **v0.2.8 (solo documentacion, 8 dic 2026):** v0.2.7 **validada por ti en Windows PowerShell 5.1** (automatica; seccion 22). P9 satisfecho. 6.2 y 6.3 cerradas. No se ha tocado `packages/handoff` ni `packages/export`.
- Siguiente tarea: rellenar `plantilla-cierre-0B.md` (T06 con ruta larga real, P1/P5/P7/P11, P3/P4, decisiones 14.1-14.3, 15 y 11) y, con ella, cerrar o no el hito 0-B antes de la tarea 0.5/0.6.

## 1. Version base identificada

| Dato | Valor |
|---|---|
| Fichero recibido | `claude-handoff-v0.2.2-hito-0B-registro-rutas-largas.zip` (sin sufijo `-rev2`) |
| SHA-256 del fichero recibido | `35de6c50dc69776c76b4048a5a5d851c56da28bfd13fdc22cf2062f6b0f9b02e` |
| Carpeta raiz | `claude-handoff-v0.2.2/` (115 ficheros, sin `node_modules`) |
| `package.json` raiz | 0.2.2 |
| `RELEASE-MANIFEST.json` | version 0.2.2, label `hito-0B-registro-rutas-largas`, createdAt 2026-12-06T22:06:09Z |
| Paquetes y extension | 0.2.0 (como indica el CHANGELOG) |

**DISCREPANCIA (historica, RESUELTA el 2026-12-07; ver seccion 10.1):** el handoff cita como ultima entrega aceptada `...registro-rutas-largas-rev2.zip` con SHA-256 `153b686a...c01d`. El ZIP recibido NO lleva `-rev2` y su hash es distinto. Ningun fichero del repo menciona "rev2". El contenido es coherente con v0.2.2 (CHANGELOG, manifiesto, ADR-0008, `riesgo-rutas-largas.md` y `faseA-...md` existen), pero **no puede confirmarse que sea la rev2**: podria ser la revision anterior. No se ha comparado con la rev2 porque no se dispone de ella. Accion para el usuario: si dispone de la rev2, adjuntarla o confirmar que este contenido es valido como base; mientras tanto se trabaja sobre este.

## 2. Decisiones aprobadas (no reabrir)

### 2.1 Deteccion preventiva
- Usar `webkitRelativePath`; comprobar que valor da realmente Chrome y Firefox.
- `MAX_SAFE_PATH = 240` provisional (no universal).
- Sin longitud de la carpeta absoluta: mostrar presupuesto estimado, sin afirmar margen real.
- Con longitud conocida: `totalEstimado = longitudCarpeta + 1 + longitudRelativaMaxima`; `margenRealEstimado = 240 - totalEstimado`.
- Margen < 100: advertencia. Margen < 20: advertencia critica.
- Recomendar ruta corta (`C:\ch`). No bloquear la importacion.

### 2.2 Recuento externo
- Windows PowerShell 5.1. Primero recuperar el texto literal validado en la fase A; no inventarlo. Si no se recupera, documentar la limitacion.
- UI con dos datos: numero de archivos encontrados y numero de errores del comando.
- Con errores: `unverified`. PowerShell 7 no validado.

### 2.3 ImportLedger
- Clases: `read`, `skipped_sensitive`, `too_large`, `read_error`.
- Invariante: `totalSeen = readOk + skippedSensitive + tooLarge + readError`.
- Errores solo: `NotFoundError`, `NotReadableError`, `SecurityError`, `AbortError`, `other`.
- No guardar rutas, nombres ni mensajes de error completos. Limite de 5 MiB se mantiene.

### 2.4 Tres ejes independientes
- Comparacion de recuentos: `unverified` / `count_matches` / `count_mismatch`.
- Resultado de lectura: leidos / sensibles omitidos / demasiado grandes / errores de lectura.
- Veredicto: automatico / manual / efectivo. Un PASS manual nunca oculta un FAIL automatico.
- `count_matches` solo indica que los recuentos coinciden; no demuestra lectura correcta.

### 2.5 Privacidad
- Informes sin rutas (absolutas o relativas), nombres de archivo, contenido, mensajes de error completos ni `sessionIds` reales.
- Sin permisos, red ni APIs privadas nuevos. Mantener CSP y permisos.

## 3. Hallazgos de la TAREA 0

### 3.1 Comando PowerShell literal: NO RECUPERADO
Buscado en: todo el repositorio (texto, docs, codigo, builds, manifiesto), el adjunto de handoff y los documentos del proyecto de claude.ai (solo contiene `plan_proyecto_extension_migracion_claude.md`, sin comando). Solo existe la descripcion en `docs/phase-0/faseA-validacion-comando-recuento.md` (seccion 6: "texto exacto PENDIENTE"). Datos que SI constan: Windows 11, Windows PowerShell 5.1 build 26100.10068, salida `archivos: 9 errores: 0`, nivel M, uso del prefijo `\\?\`, cuenta ocultos.
**Consecuencia:** no se puede presentar ningun comando como validado. Para la TAREA 5 el usuario debe aportar el texto exacto (historial de la conversacion de la fase A) o aceptar que se documente como "no validado/no recuperado". Mientras tanto, no escribir ningun comando en el repositorio.

### 3.2 Estado real del repositorio
- No es un repositorio git (ZIP extraido). No hay historial de commits; "guardar en el repositorio" = modificar el arbol de ficheros y entregar copia de trabajo.
- Solo documentacion nueva respecto a v0.2.2: este archivo. Codigo, builds, fixtures y pruebas sin tocar.

### 3.3 Documentacion relevante
| Fichero | Contenido |
|---|---|
| `docs/phase-0/riesgo-rutas-largas.md` | Registro de R-RUTAS (264 car. fichero afectado; carpeta 132; Chrome `NotFoundError`; Firefox omision 8 de 9) |
| `docs/phase-0/faseA-validacion-comando-recuento.md` | Validacion de la plantilla de recuento (sin texto del comando) |
| `docs/decisions/0008-completitud-importacion-manual.md` | ADR de las tres capas (pendiente de implementacion) |
| `docs/phase-0/resultados-manuales-0.4.md` | Registro de pruebas manuales, niveles A/M/R/P/X, pendientes P1-P11 |
| `docs/phase-0/matriz-compatibilidad.md`, `diferencias-navegadores.md`, `protocolo-0.4.md`, `plantilla-resultados-0.4.md`, `hito-0B-informe-cierre.md` | Matriz, protocolo y cierre del hito (seccion 14: limite de 5 MiB) |
| `docs/privacy.md`, `docs/permisos.md`, `docs/decisions/0007-permisos-y-csp.md` | Privacidad y permisos |

### 3.4 Codigo relevante para tareas posteriores
| Modulo | Papel | Tareas |
|---|---|---|
| `apps/extension/src/lib/folder-import.ts` (55 lineas) | `toImportedFiles`, `FileLike`, `MAX_READ_BYTES` (5 MiB), `NotRead`/`NotReadReason` (`sensitive_filename`, `too_large`, `read_error`); usa `webkitRelativePath`; el `catch` de lectura descarta el tipo de error | 1, 2, 3 |
| `apps/extension/src/lib/summary.ts` | `ImportSummary` (contiene `sessionIds`, `notReadByUi`, `totalFilesSeen`), `summarize`, `SYNTHETIC_EXPECTED`, `compareWithSynthetic` | 3, 4, 6 |
| `apps/extension/src/lib/report.ts` | `DiagnosticReport` (`claude-handoff-diagnostics/1`), `TEST_DEFS`, `TestResult` | 4, 6 |
| `apps/extension/src/entrypoints/diagnostics/main.ts` (420 lineas) | `runImport` (l.~210), `buildReport` (l.~260), UI de T06 | 2, 5, 6 |
| `packages/adapters-source/claude-cowork/src/index.ts` | `isSensitivePath`, `parseClaudeCoworkImport` | 3 (solo lectura) |
| `apps/extension/test/unit/import-flow.test.ts`, `guards-apis-zip.test.ts`, `test/dom/diagnostics-smoke.test.ts`, `test/build/builds.test.ts` | Pruebas a ampliar/regresion | 7, 9 |
| `fixtures/synthetic/claude-cowork/tree` | Fixture de 9 ficheros usado en T06 | 7 |
| `tools/package-release.mjs` | Genera ZIP + `RELEASE-MANIFEST.json` | 10 |

### 3.5 Puntos de atencion para tareas futuras (observados, sin decidir)
- `ImportSummary.sessionIds` se incluye hoy en el informe (`importSummary`) y en `SYNTHETIC_EXPECTED`; la regla de privacidad 2.5 exige no exportar `sessionIds` reales -> afecta a la TAREA 6 (y a como `compareWithSynthetic` detecta el fixture, que depende de `local_s1`).
- `NotRead.path` guarda rutas en memoria; el informe actual exporta solo `notReadByUi` (recuento). El `ImportLedger` no debe conservar rutas.
- El `catch` de lectura no registra el nombre del error: la clasificacion exigida (TAREA 3) requiere capturarlo.
- Los builds en `apps/extension/builds/` son artefactos incluidos en el ZIP; cualquier cambio de codigo exigira regenerarlos (TAREA 9/10).

## 4. Tareas

| Tarea | Estado |
|---|---|
| 0 Inspeccionar repositorio y preparar registro | **Completada** |
| 1 Calculo de rutas | **Completada y validada sobre rev2 en Windows** (secciones 9 y 10) |
| 2 Integrar deteccion en importacion | **Implementada; pruebas automaticas OK (Linux); validacion manual en Windows pendiente** (seccion 11) |
| 3 ImportLedger | **Implementada; pruebas automaticas OK (Linux)**; validacion manual en Windows pendiente (seccion 13) |
| 4 Resultados y veredictos | **4A validada; 4B implementada (esta copia)** |
| 5 Recuento externo e interfaz | Pendiente (bloqueada parcialmente por 3.1) |
| 6 JSON y privacidad | Pendiente |
| 7 Fixtures y regresion | Pendiente |
| 8 Documentacion | Pendiente |
| 9 Validacion completa | Pendiente |
| 10 ZIP v0.2.3 | Pendiente |

## 5. Archivos modificados
| Tarea | Fichero | Cambio |
|---|---|---|
| 0 | `docs/phase-0/R-RUTAS-PROGRESS.md` | Creado |
| 1 | `apps/extension/src/lib/path-budget.ts` | Creado (modulo puro) |
| 1 | `apps/extension/test/unit/path-budget.test.ts` | Creado (44 pruebas) |
| 1 | `docs/phase-0/R-RUTAS-PROGRESS.md` | Actualizado |

| 2 | `apps/extension/src/lib/path-check.ts` | Integracion deteccion rutas |
| 2 | `apps/extension/src/entrypoints/diagnostics/main.ts` | UI rutas |
| 2-CORRECCION | (ver seccion 12) | Correccion root-cause parcial |
| 3 | `apps/extension/src/lib/import-ledger.ts` | ImportLedger puro |
| 3 | `apps/extension/test/unit/import-ledger*.test.ts` | Pruebas ledger |
| 3 | `apps/extension/src/lib/folder-import.ts` | Integracion ledger |
| 3 | `apps/extension/src/entrypoints/diagnostics/main.ts` | Linea #ledger-line |
| 4A | `apps/extension/src/lib/import-results.ts` | Motor recuentos/lectura/veredictos |
| 4A | `apps/extension/test/unit/import-results.test.ts` | Pruebas motor |
| 4B | `apps/extension/src/lib/verdict-state.ts` | Estado T06 ejes/persistencia |
| 4B | `apps/extension/src/entrypoints/diagnostics/main.ts` | Integracion T06 UI |
| 4B | `apps/extension/test/unit/verdict-state.test.ts` | Pruebas unitarias 4B |
| 4B | `apps/extension/test/dom/diagnostics-verdicts-page.test.ts` | DOM pagina T06 |
| 4B | `apps/extension/test/dom/diagnostics-verdicts-legacy.test.ts` | DOM legacy T06 |
| 4B | `apps/extension/test/dom/diagnostics-report-compat.test.ts` | Compat JSON |
| 4B | `docs/phase-0/R-RUTAS-PROGRESS.md` | Este registro |

Nota: la tabla de esta seccion estuvo desactualizada desde TAREA 2; se completan filas 2–4B aqui sin borrar el historial previo de la seccion.


## 6. Pruebas ejecutadas (TAREA 0, Linux, Node v22.23.5, `npm ci` limpio)
| Comando | Resultado |
|---|---|
| `npm run typecheck` (raiz + extension, `wxt prepare` + `tsc --noEmit`) | Sin errores |
| `npm test` | 9 ficheros, **133 tests pasan** |
| `npm run test:ext` (sobre los builds incluidos) | 1 fichero, **25 tests pasan** |
| `npm run build:ext`, `npm run lint:ext`, `npm audit` | **No ejecutados** en la TAREA 0 (no hay cambios de codigo que lo requieran) |

Estas pruebas son automaticas en Linux; no sustituyen las pruebas en Chrome/Firefox en Windows.

## 7. Problemas encontrados
1. Discrepancia de version/hash con la rev2 citada (seccion 1).
2. Texto del comando PowerShell no recuperable (seccion 3.1).
3. `sessionIds` presentes en el informe actual (seccion 3.5).

## 8. Ultimo punto seguro (TAREA 0; ver seccion 9 para el actual)
v0.2.2 tal como se recibio + este archivo. El comportamiento de la aplicacion es identico al de v0.2.2 (codigo, builds y fixtures sin modificar). Continuar con la **TAREA 1** (modulo puro de calculo de rutas, con pruebas unitarias; sin integrar todavia en la importacion).

## 9. TAREA 1 - Calculo de rutas (completada)

### 9.1 Base de trabajo (IMPORTANTE)
El usuario indico que la base correcta es v0.2.2 **rev2** en `C:\ch\revision\rev2-trabajo\claude-handoff-v0.2.2` (114 hashes verificados). Esa carpeta NO es accesible desde este entorno. La TAREA 1 se hizo sobre la copia recibida en la TAREA 0 (SHA-256 `35de6c50...9b02e`, sin `-rev2`). Como la tarea solo AGREGA dos ficheros nuevos y actualiza este registro, **no depende de las diferencias entre revisiones**, pero no se ha comprobado sobre la rev2. Al copiar a la carpeta rev2: anadir los dos ficheros nuevos y, para este registro, fusionar (si el de la rev2 difiere del de la TAREA 0, conservar las secciones 1 y 3 con la base rev2 verificada).

### 9.2 Que se implemento
`apps/extension/src/lib/path-budget.ts` (convencion: logica pura en `apps/extension/src/lib/`; pruebas en `apps/extension/test/unit/`). Sin imports, sin DOM, sin red.
- Constantes: `MAX_SAFE_PATH = 240` (provisional), `WARNING_MARGIN = 100`, `CRITICAL_MARGIN = 20`, `RECOMMENDED_SHORT_PATH = 'C:\\ch'`.
- `maxRelativeLength(paths)`: longitud relativa maxima (0 si vacia; ignora no-cadenas).
- `classifyMargin(margin)`: `ok` (>=100), `warning` (20..99), `critical` (<20, incluye 0 y negativos); NaN/no numerico -> `unknown`.
- `assessPathBudget(paths, folderLength?)`: devuelve `fileCount`, `invalidEntries`, `maxRelativeLength`, `folderBudget`, `folderLengthKnown`, `folderLengthInvalid`, `estimatedTotal`, `estimatedMargin`, `level`, `recommendShortPath`, `blocksImport: false`.

### 9.3 Decisiones de implementacion (aplican las decisiones aprobadas; las siguientes son interpretaciones de detalle)
1. **Sin longitud de carpeta**: `estimatedTotal`, `estimatedMargin` = `null` y `level = 'unknown'`. Solo se da `folderBudget = 240 - 1 - maxRelativeLength` (longitud maxima de carpeta absoluta para margen >= 0), descrito como estimacion; puede ser negativo. Interpretacion de "presupuesto estimado": confirmar en la TAREA 2/5 como se muestra.
2. **Con carpeta**: `estimatedTotal = folderLength + 1 + maxRelativeLength`; `estimatedMargin = 240 - estimatedTotal`.
3. Limites: margen 100 -> ok; 99 -> warning; 20 -> warning; 19 -> critical; margen negativo -> critical.
4. `folderLength` valido = entero seguro >= 1. Si se pasa otro valor (0, negativo, decimal, NaN, Infinity, no numerico) se trata como desconocida y se marca `folderLengthInvalid`. `null`/`undefined` = no proporcionada. Nunca se lanzan excepciones.
5. Longitud en unidades UTF-16 (`string.length`), sin normalizar separadores (`/` y `\` cuentan 1).
6. Sin rutas validas: sin presupuesto ni nivel (`unknown`).
7. El resultado no contiene rutas ni nombres (comprobado por prueba).
8. `blocksImport` es siempre `false` (decision aprobada: no bloquear).

### 9.4 Limitaciones y puntos abiertos para la TAREA 2
- **Segmento raiz**: `webkitRelativePath` empieza por el nombre de la carpeta elegida. Si `folderLength` es la ruta absoluta de esa carpeta (ya incluye su nombre), pasar `webkitRelativePath` tal cual **sobreestima** el total en `len(nombreRaiz)+1`. Hay que decidir en la TAREA 2 si se quita el primer segmento (hay que comprobar el valor real que dan Chrome y Firefox: aun NO observado).
- Los navegadores no dan la ruta absoluta; de donde sale `folderLength` (entrada manual del usuario, por ejemplo) se decide en la TAREA 2/5.
- 240 es provisional: no se ha medido ningun umbral real. Esta tarea no demuestra que Chrome o Firefox fallen o no a partir de ese valor.
- Los textos de aviso para el usuario NO estan en este modulo (UI, tareas posteriores).
- No integrado en `folder-import.ts`, UI, informe JSON ni builds.

### 9.5 Pruebas ejecutadas (Linux, Node v22.23.5)
| Comando | Resultado |
|---|---|
| `npx vitest run apps/extension/test/unit/path-budget.test.ts` | 1 fichero, **44 pruebas pasan** |
| `npm run typecheck` (raiz + extension) | Sin errores (exit 0) |
| `npm test` | 10 ficheros, **177 pruebas pasan** (133 previas + 44 nuevas) |
| `npm run test:ext` | 1 fichero, **25 pruebas pasan** (builds sin tocar) |
| `diff -rq` contra el arbol de la TAREA 0 | Solo difieren: `path-budget.ts` y `path-budget.test.ts` (nuevos) y este registro |
No ejecutados: `build:ext`, `lint:ext`, `npm audit` (sin cambios en builds ni dependencias). **No se ha probado nada en Chrome ni Firefox en Windows**: esta tarea solo cubre logica pura.

### 9.6 Ultimo punto seguro
Base TAREA 0 + `path-budget.ts` + sus pruebas. Comportamiento de la aplicacion, builds, permisos, CSP, informe JSON y `folder-import.ts` **sin cambios**. Continuar con la **TAREA 2**.

## 10. TAREA 1 - Validacion manual sobre la base rev2 en Windows (registro del 2026-12-07)

Esta seccion registra lo que **informo el usuario**. Es validacion MANUAL (nivel M), distinta de las pruebas automaticas ejecutadas por Claude en Linux (seccion 9.5). No modifica codigo, pruebas, builds, manifiestos ni dependencias.

### 10.1 Base de trabajo confirmada
| Dato | Valor |
|---|---|
| Carpeta de trabajo del usuario | `C:\ch\revision\rev2-trabajo\claude-handoff-v0.2.2` |
| ZIP base | `claude-handoff-v0.2.2-hito-0B-registro-rutas-largas-rev2.zip` |
| SHA-256 del ZIP base | `153b686af304bddd1fd36fbf64230c042db471833a34fa52881aeaf24183c01d` |
| Verificacion previa informada | Etiqueta de manifiesto `hito-0B-registro-rutas-largas-rev2`; 114 ficheros del manifiesto; 114 hashes correctos; 0 ausentes; 0 incorrectos |
| Origen de los tres ficheros de la TAREA 1 | ZIP independiente entregado por Claude (`tarea1-ficheros-nuevos.zip`), incorporados a esa carpeta |

Con esto queda resuelta la discrepancia de la seccion 1 (la base de la TAREA 0 y la TAREA 1 en Linux fue una copia sin `-rev2`, hash `35de6c50...9b02e`). La **base aceptada es la rev2**. Las secciones 1 y 3 se conservan como historial de la TAREA 0.

### 10.2 Entorno informado
Windows 11; Windows PowerShell 5.1; Node/npm del entorno local (version no indicada); Vitest 5.1.2; WXT 0.21.5.

### 10.3 Resultados informados por el usuario (Windows, nivel M)
| Comando | Resultado informado |
|---|---|
| `npm ci` | Correcto. 476 paquetes anadidos, 483 auditados, 0 vulnerabilidades notificadas. Avisos de dependencias obsoletas/deprecadas; no se actualizo ninguna dependencia |
| `npm run typecheck --workspace=apps/extension` | Correcto. `wxt prepare` termino bien; TypeScript sin errores |
| `npx vitest run apps/extension/test/unit/path-budget.test.ts` | 1 fichero aprobado; **44/44 pruebas aprobadas** |
| `npm run check` | TypeScript raiz y extension correctos; **10/10 ficheros de pruebas; 177/177 pruebas aprobadas** |
| `npm run check:ext` | Build Chrome MV3 correcto; build Firefox MV3 correcto; **25/25 pruebas de extension aprobadas**; `web-ext lint`: 0 errores, 0 avisos, 0 notificaciones |

### 10.4 Conclusion de la validacion
- `path-budget.ts` y sus 44 pruebas fueron **comprobados en Windows** sobre la base rev2. Coincide con el resultado de Linux (44/44; global 177/177; extension 25/25).
- **TAREA 1: implementada y validada sobre la base rev2.**

### 10.5 Lo que esta validacion NO demuestra
- **No** se ejecuto `npm audit` de forma independiente en esta validacion. Solo consta la auditoria incluida en `npm ci` (0 vulnerabilidades notificadas).
- **No** se probo nada en Chrome ni Firefox: es logica pura y las pruebas de extension no usan el selector de carpetas de un navegador.
- **R-RUTAS sigue CRITICO - ABIERTO.** **T06 sigue SIN CERRAR** (no es PASS) y el **Hito 0-B sigue NO aprobado**.
- Los resultados manuales previos (T06 ruta corta PASS / ruta larga FAIL en Chrome y Firefox, Fase A, niveles R de T01-T11 y P01, pendientes P1-P11) **no cambian** y no se convierten en pruebas superadas.
- No hay evidencia de que el umbral 240 corresponda al fallo real; sigue siendo provisional.

### 10.6 Pendiente conservado para la TAREA 2
**Comprobacion real, en Chrome y Firefox en Windows, de como `webkitRelativePath` representa la carpeta raiz seleccionada** (si incluye el nombre de la carpeta como primer segmento y en que formato). Debe resolverse en la TAREA 2 **antes** de calcular el presupuesto de ruta absoluta (ver 9.4, "Segmento raiz"). Hasta entonces no se afirma ningun comportamiento de ambos navegadores.

### 10.7 Ultimo punto seguro (actual)
v0.2.2 rev2 (ZIP `153b686a...c01d`) + `path-budget.ts` + `path-budget.test.ts` + este registro, validado en Windows. Comportamiento de la aplicacion, `folder-import.ts`, interfaz, informe JSON, permisos, CSP y builds **sin cambios**. La **TAREA 2 esta pendiente de autorizacion/inicio**.

## 11. TAREA 2 - Integracion de la deteccion de rutas en la importacion (2026-12-07)

Autorizada por el usuario sobre la carpeta de trabajo con base rev2 + TAREA 1 + registro actualizado (comprobado antes de modificar: existian `path-budget.ts`, `path-budget.test.ts` y este registro con la seccion 10). Trabajo hecho en el entorno Linux de Claude sobre la copia equivalente.

### 11.1 Comprobacion de `webkitRelativePath` (paso obligatorio)
Como se obtiene: `FileLike.webkitRelativePath` de cada `File` de `input[type=file][webkitdirectory]` (`main.ts`/`folder-import.ts`, sin cambios en este ultimo; si esta vacio, `folder-import.ts` usa `f.name`).

| Navegador / SO | Observado | Estado |
|---|---|---|
| **Chromium 158.0.8127.88, Linux** (Playwright, headless) | El primer segmento ES el nombre de la carpeta seleccionada (`Mi Carpeta/a.txt`, `Mi Carpeta/sub/b.txt`); separador `/`; incluye ocultos (`.hidden/`) | **Observado de verdad** (no es Chrome ni Windows) |
| **Chrome en Windows 11** | - | **PENDIENTE: no probado** |
| **Firefox en Windows 11** | - | **PENDIENTE: no probado** (Firefox tampoco estaba disponible en el entorno Linux) |

No se asume que Chrome/Firefox en Windows se comporten igual. Para observarlo, la interfaz muestra ahora (solo numeros) la longitud maxima relativa y, con ruta indicada, el resultado de la comprobacion; las pruebas automaticas cubren tambien el separador `\` y mezclas por si algun navegador las diera. **Esto no se ha visto en Windows.**

### 11.2 Que se implemento
- **Nuevo `apps/extension/src/lib/path-check.ts`** (puro; reutiliza `assessPathBudget`, sin duplicar formulas):
  - `stripRootSegment`: quita el primer segmento solo si TODAS las rutas comparten raiz (`single_root`); si no (`no_root`, `inconsistent`, `empty`) no quita nada. Informa el separador observado (`slash`/`backslash`/`mixed`/`none`).
  - `resolveFolderLength`: acepta la ruta absoluta pegada por el usuario (comillas, prefijo `\\?\`, UNC, barra final), usa **solo su longitud** y la valida: el ultimo segmento debe coincidir (sin distinguir mayusculas) con la carpeta raiz seleccionada. Si no coincide / no es absoluta / no hay raiz unica, se ignora y el margen queda **no verificado**.
  - `analyzeSelection` y `describeAnalysis` (mensajes sin rutas ni nombres).
  - **Sin doble conteo:** la longitud de carpeta ya incluye su nombre, y el primer segmento de `webkitRelativePath` se quita; asi `total = carpeta + 1 + relativaMaxima` coincide con la longitud real (probado).
- **`apps/extension/src/entrypoints/diagnostics/main.ts`** (modificado): importa `path-check`; en la tarjeta T06 anade un campo opcional "Ruta absoluta de la carpeta" + boton "Calcular margen" + panel de resultados (`#path-panel`). El analisis se ejecuta al seleccionar la carpeta, **antes de leer ficheros**, dentro de `try/catch` (un fallo no detiene la importacion). Al elegir otra carpeta se borra la ruta indicada. El valor pegado solo se usa en la pagina: no se guarda en `storage` ni se exporta.
- Mensajes: longitud relativa maxima, presupuesto estimado, margen (solo si se conoce correctamente la carpeta; si no, "Margen absoluto NO verificado"), nivel (correcto/advertencia/critico/desconocido), recomendacion de `C:\ch` en advertencia/critico con la salvedad de que **no garantiza** que el navegador lea todos los archivos. `MAX_SAFE_PATH = 240`, 100 y 20 sin cambios.
- **No cambiado:** `folder-import.ts`, `path-budget.ts`, `summary.ts`, `report.ts` (esquema JSON), veredictos, limite de 5 MiB, permisos, CSP, red, dependencias. No hay ImportLedger.

### 11.3 Archivos de la tarea
| Fichero | Cambio |
|---|---|
| `apps/extension/src/lib/path-check.ts` | Nuevo |
| `apps/extension/src/entrypoints/diagnostics/main.ts` | Modificado (import, panel de rutas, `renderPathAnalysis`, llamada en `runImport`, tarjeta T06) |
| `apps/extension/test/unit/path-check.test.ts` | Nuevo (31 pruebas) |
| `apps/extension/test/dom/diagnostics-paths.test.ts` | Nuevo (5 pruebas, jsdom) |
| `docs/phase-0/R-RUTAS-PROGRESS.md` | Actualizado |
Pruebas existentes: no modificadas ni eliminadas.

### 11.4 Pruebas ejecutadas (Linux, Node v22.23.5; automaticas, navegador simulado)
| Comando | Resultado |
|---|---|
| `npx vitest run` de los dos ficheros nuevos | 36/36 pasan |
| `npm run check` (typecheck raiz + extension + `npm test`) | exit 0; **12 ficheros, 213/213 pruebas** (177 previas + 36 nuevas) |
| `npm run check:ext` (build Chrome y Firefox + `test:ext` + `web-ext lint`) | exit 0; build correcto; **25/25**; lint 0 errores, 0 avisos |
| Comparacion de manifiestos de los builds regenerados con los originales | Identicos (permisos y CSP sin cambios) |
`npm audit` **no ejecutado**. Cobertura: integracion con el flujo (`toImportedFiles` intacto y sin bloqueo en niveles correcto/advertencia/critico/desconocido), raiz incluida, sin doble conteo, carpeta desconocida, rutas cortas, advertencia, critico, vacias/invalidas, privacidad (sin nombres ni ruta indicada en resultado ni mensajes), y que el informe JSON no incorpora datos de rutas. **No se probo en Chrome ni Firefox.**

### 11.5 Builds
Para ejecutar `check:ext` se regeneraron los builds en el entorno de Claude y **despues se restauraron los originales**: los builds NO forman parte de esta entrega (el JS compilado cambia de nombre con el hash). Los builds actuales del repositorio **no reflejan** el codigo de la TAREA 2 hasta que se regeneren con `npm run build:ext` (el usuario lo hace en la prueba manual; el cierre formal queda para las TAREAS 9 y 10).

### 11.6 Limitaciones
- 240 sigue siendo un umbral provisional no demostrado; el calculo no demuestra que un fichero se leera o no.
- La longitud de carpeta depende de que el usuario pegue la ruta correcta (el navegador no la da). Sin ella, solo hay presupuesto.
- Longitud medida en unidades UTF-16; la ruta real en disco puede diferir (enlaces, normalizacion, 8.3).
- Comportamiento de Chrome y Firefox en Windows: **no observado** (11.1).

### 11.7 Pruebas manuales que debe ejecutar el usuario en Windows (Chrome y Firefox, por separado)
1. `npm run build:ext`; recargar la extension en Chrome y en Firefox (carga temporal) y abrir el diagnostico.
2. Seleccionar el fixture `fixtures/synthetic/claude-cowork/tree` en **ruta corta** (por ejemplo `C:\ch\tree`). Anotar: "Longitud relativa maxima detectada", presupuesto y nivel con el campo vacio. Esperado en el fixture: la maxima es la de `local-agent-mode-sessions/org-synthetic/acct-synthetic/local_s1/.claude/projects/-sessions-demo-outputs/cli-1/subagents/sub-1.jsonl` menos la raiz (comprobar con el recuento propio; no hay valor garantizado).
3. Pegar la ruta absoluta de `tree` (Explorador: Mayus + clic derecho > Copiar como ruta de acceso) y pulsar "Calcular margen". Debe aparecer total y margen, y la longitud de carpeta indicada debe ser la real (comprobar con `"<ruta>".Length` si se desea). **Si aparece "no coincide con la carpeta seleccionada", anotarlo: indicaria que el primer segmento difiere del esperado.**
4. Repetir con la carpeta en su **ruta larga original** (carpeta de 132, fichero de 264): esperado nivel critico con la ruta indicada (total 264 si el relativo maximo es 131) y la recomendacion de `C:\ch`. Confirmar que la importacion sigue ejecutandose (T06 puede seguir FAIL: eso es el problema de fondo, **no** lo resuelve esta tarea).
5. Por cada navegador, confirmar: primer segmento = nombre de la carpeta elegida (si/no), separador usado, y si `totalFilesSeen` cambia al pasar de ruta corta a larga (Firefox: 8 en vez de 9).
6. Confirmar que el JSON de diagnostico exportado no contiene rutas ni la ruta pegada.
Registrar los resultados como nivel M; hasta entonces el comportamiento de Chrome/Firefox en Windows sigue **PENDIENTE** y R-RUTAS, T06 y el hito 0-B **siguen abiertos**.

### 11.8 Ultimo punto seguro
Base rev2 + TAREA 1 + TAREA 2 (codigo y pruebas listos en Linux; builds sin regenerar). Siguiente: TAREA 3 (ImportLedger), solo tras autorizacion y, preferiblemente, tras la validacion de Windows de 11.7.

## 12. TAREA 2-CORRECCION - Comparacion de la ruta absoluta con la carpeta seleccionada (2026-12-07)

Estado: **codigo y pruebas listos en Linux; causa raiz NO demostrada; pendiente de validacion manual en Windows (Chrome y Firefox).** R-RUTAS, T06 y el hito 0-B siguen **abiertos**. No se ha iniciado la TAREA 3.

### 12.1 Defecto informado (datos del usuario, nivel M, Windows 11 + Chrome)
Carpeta `tree` seleccionada e identica ruta absoluta pegada (292 caracteres segun PowerShell; terminada en `\tree`). La interfaz mostro relativo maximo 131, presupuesto 108, "Margen absoluto NO verificado" y "El ultimo segmento de la ruta indicada no coincide con la carpeta seleccionada; se ignora". T06: PASS, 9 ficheros. (La ruta personal completa no se reproduce en el repositorio; las pruebas usan una ruta sintetica de la misma estructura y 292 caracteres.)

### 12.2 Investigacion (respuestas a las preguntas de la tarea)
1. **Nombre de la carpeta seleccionada:** no se lee de ningun otro sitio. Se obtiene SOLO del primer segmento de `webkitRelativePath` (primera ruta valida) en `analyzeSelection`, y solo si todas las rutas comparten ese primer segmento (`single_root`).
2. **Valor de `webkitRelativePath`:** en Chromium 158/Linux, `tree/...` con `/` (seccion 11.1). En Chrome/Windows: la interfaz mostro relativo 131, lo que solo es posible si se quito un unico primer segmento comun (con raiz inconsistente habria sido 136); **el nombre exacto de ese segmento en Windows NO se ha observado**.
3. **Ultimo segmento de la ruta absoluta:** `parseFolderPath` (quita comillas, prefijo `\\?\`, separadores finales y toma lo posterior al ultimo `\` o `/`).
4/5. **Por que dos rutas "identicas" daban discrepancia: NO DEMOSTRADO.** Reproduccion en Linux con el fixture real (9 rutas `tree/...`) y una ruta sintetica de 292 caracteres: **el codigo anterior ya devolvia carpeta 292, relativo 131, total 424, margen -184, critico**, tambien con comillas, barra final, `/`, mayusculas distintas y espacios/CRLF. Ninguno de esos casos fallaba. Por tanto el defecto **no esta en la extraccion del ultimo segmento ni en los separadores/comillas**, y **no se atribuye a Windows, a Chrome ni al usuario**: no hay prueba de ello. Con el codigo anterior, el mensaje "no coincide" solo puede salir si, tras limpiar, `ultimo segmento != primer segmento comun` sin distinguir mayusculas. Hipotesis compatibles con los datos y NO verificadas: (a) caracteres invisibles o formas Unicode distintas en el texto pegado o en el nombre devuelto por el navegador; (b) un primer segmento de `webkitRelativePath` distinto de `tree` en Chrome/Windows con rutas largas; (c) que la copia de `path-check.ts` ejecutada no fuese la entregada (build sin regenerar). La medida de PowerShell (292) coincide con una cadena sin caracteres invisibles, lo que debilita (a) para esa cadena, pero no se sabe si es identica a la pegada en el campo.

### 12.3 Correccion aplicada (endurece y hace observable; no oculta el problema)
Modificado `apps/extension/src/lib/path-check.ts`:
- Se eliminan del texto pegado los caracteres invisibles (controles, U+00AD, U+200B-U+200F, U+202A-U+202E, U+2060-U+2064, U+2066-U+2069, U+FEFF) antes de medir y comparar; se informa cuantos ("Aviso: se ignoraron N caracteres invisibles"). La longitud usada es la de la ruta ya limpia.
- Ambos nombres (carpeta raiz y ultimo segmento) se normalizan a **NFC**; la comparacion sigue siendo **exacta** (sin parciales) e **insensible a mayusculas**.
- Nueva `resolveFolderDetail` (`resolveFolderLength` se conserva como envoltorio con la misma salida) y nuevo campo `folderCheck` en `analyzeSelection` con datos NUMERICOS: longitud del nombre raiz, longitud del ultimo segmento y caracteres invisibles eliminados. `analysis.folder` mantiene su forma.
- Mensajes: ante discrepancia real, "**No verificado**: el ultimo segmento de la ruta indicada no coincide con la carpeta seleccionada (A frente a B caracteres); se ignora..." (A y B son longitudes; no se muestran nombres). Sin raiz unica fiable: "**No verificado**: no se pudo determinar de forma fiable la carpeta raiz seleccionada..." (nunca "no coincide").
- No se eliminan segmentos interiores (un `tree/` interior no se quita); no se aceptan coincidencias parciales; formula, umbral 240 (provisional, no es limite universal de Windows ni de Chrome), 100/20 y "nunca bloquea" sin cambios.
- No modificados: `main.ts`, `path-budget.ts`, `folder-import.ts`, JSON, permisos, CSP, red, dependencias, limite de 5 MiB.

**Como diagnosticar en Windows con esta version:** si vuelve a salir "No verificado ... (A frente a B caracteres)", A y B dicen si las longitudes difieren (p. ej. 4 frente a 5 indicaria un caracter extra o un nombre raiz distinto) o son iguales (caracteres distintos con la misma longitud). Eso acotara la causa sin exponer nombres.

### 12.4 Archivos
| Fichero | Cambio |
|---|---|
| `apps/extension/src/lib/path-check.ts` | Modificado |
| `apps/extension/test/unit/path-check-correccion.test.ts` | Nuevo (35 pruebas) |
| `apps/extension/test/dom/diagnostics-292.test.ts` | Nuevo (3 pruebas, jsdom) |
| `docs/phase-0/R-RUTAS-PROGRESS.md` | Actualizado |
Pruebas existentes: sin modificar ni eliminar (las 36 de la TAREA 2 siguen pasando con el codigo nuevo).

### 12.5 Pruebas anadidas (cubren los 10 puntos pedidos)
Ruta con `\` y `tree` final; con `/`; entre comillas; con separador final (simple y doble); mayusculas; `webkitRelativePath` con raiz como primer segmento (sin doble conteo, raiz con espacios/acentos, NFC/NFD); coincidencia verdadera; discrepancias verdaderas (otra carpeta, prefijo, sufijo, `tree` solo en medio, nombre con punto, letra cirilica); informacion insuficiente (raices distintas, sin raiz, mezcla, raiz vacia, seleccion vacia -> "No verificado"); caracteres invisibles; no bloqueo; y el **caso de 292** con el fixture real (292 / 131 / 424 / -184 / critico) tanto a nivel de logica como en la pagina (jsdom). Ejecutadas contra el codigo anterior, los casos de la ruta de 292 (y sus variantes de comillas, barra, `/`, mayusculas, espacios) **ya pasaban**; los demas fallan o no compilan ahi porque usan funciones o mensajes nuevos (esto confirma que la correccion anade comportamiento, no que arregle la causa del informe de Windows).

### 12.6 Validacion ejecutada (Linux, Node v22.23.5, automatica; navegador simulado)
| Comando | Resultado |
|---|---|
| `npm run check` | exit 0; **14 ficheros, 251/251 pruebas** (213 + 38 nuevas); typecheck correcto |
| `npm run check:ext` | exit 0; builds Chrome y Firefox correctos; **25/25**; `web-ext lint` 0 errores, 0 avisos, 0 notificaciones |
| `npm audit` | **0 vulnerabilidades** (exit 0) |
| Manifiestos de los builds regenerados vs originales | Identicos (permisos y CSP sin cambios) |
**En Windows no se ha ejecutado nada en esta tarea.** No se ha probado Chrome ni Firefox. Los builds se regeneraron solo para ejecutar `check:ext` y se restauraron los originales: NO forman parte de la entrega y hay que regenerarlos con `npm run build:ext`.

### 12.7 Limitaciones pendientes
- Causa raiz del informe de Windows no demostrada (12.2); la correccion puede no resolverla si es (b) o (c).
- Comportamiento real de `webkitRelativePath` en Chrome y Firefox (Windows): sin observar.
- El mensaje de discrepancia solo da longitudes: si no basta, se necesitaria una observacion adicional controlada (decision del usuario).
- Medida en unidades UTF-16; rutas reales en disco pueden diferir (enlaces, 8.3).

### 12.8 Validacion manual pendiente (Windows, Chrome y Firefox por separado)
1. Copiar los ficheros de la entrega, `npm run build:ext`, **recargar la extension** (comprobar que es el build nuevo).
2. Seleccionar la carpeta `tree` de la copia de 292 caracteres; pegar exactamente su ruta; "Calcular margen". Esperado: carpeta 292, relativo 131, total 424, margen -184, critico, sin mensaje de discrepancia.
3. Si aparece "No verificado ... (A frente a B caracteres)" o "Aviso: se ignoraron N caracteres invisibles", anotar A, B y N (no nombres) y reenviarlos.
4. Repetir con una ruta correcta de otra carpeta: debe aparecer "No verificado" por discrepancia.
5. Confirmar que T06 sigue ejecutandose y que el JSON exportado no contiene rutas.
Hasta entonces TAREA 2-CORRECCION queda **pendiente de validacion**, no cerrada.

### 12.9 Ultimo punto seguro
Base rev2 + TAREA 1 + TAREA 2 + TAREA 2-CORRECCION (Linux). Siguiente: validacion manual 12.8; la TAREA 3 solo tras tu autorizacion.

## 13. TAREA 3 - ImportLedger (2026-12-07)

### 13.1 Estado de partida (informado por el usuario, nivel M, NO ejecutado por Claude)
Validacion en Windows de TAREA 2-CORRECCION: `npm run check` 251/251; `npm run check:ext` builds Chrome y Firefox correctos, 25/25, lint sin errores; `npm audit` 0 vulnerabilidades. Pruebas manuales: Chrome, comparacion de carpeta correcta y T06 con 9 ficheros detectados y 2 no leidos por la UI; Firefox, el usuario confirma que funciona con ruta larga.
**No se declara demostrado el calculo de una ruta absoluta real de 292 caracteres:** Windows puede entregar nombres cortos 8.3 al copiar la ruta desde el Explorador, por lo que la longitud pegada puede no ser la real. R-RUTAS y T06 siguen **abiertos**; el hito 0-B sigue **sin aprobar**.

### 13.2 Diseno del ledger (`apps/extension/src/lib/import-ledger.ts`, modulo puro)
- Estados finales por archivo (`FILE_STATUSES`): `read`, `skipped_sensitive`, `too_large`, `read_error`.
- Invariante: `totalSeen = readOk + skippedSensitive + tooLarge + readError`. `verifyLedgerInvariant(snapshot)` lo comprueba (y que el desglose de errores sume `readError`).
- Clase `ImportLedger`: `record(fileIndex, outcome)` y `snapshot()`.
  - Identidad: cada archivo se identifica por su **posicion** (entero >= 0) en la lista procesada, solo para impedir doble conteo. No se guardan rutas ni nombres; los indices no salen en el snapshot.
  - **Duplicados:** un segundo registro del mismo indice se RECHAZA (`{ok:false, reason:'duplicate'}`), el primer resultado se conserva (no se cambia silenciosamente) y se cuenta en `rejectedDuplicates`, fuera de `totalSeen`.
  - **Invalidos:** indice no entero seguro >= 0 -> `invalid_index`; estado desconocido -> `invalid_outcome`; ambos cuentan en `rejectedInvalid` y no "gastan" el indice. Nunca lanza excepciones.
  - Errores: `classifyReadError` lee SOLO `error.name` y lo acepta unicamente si es exactamente `NotFoundError`, `NotReadableError`, `SecurityError` o `AbortError`; cualquier otra cosa (incluido un valor no-objeto, un nombre con otra capitalizacion o un getter hostil) -> `other`. El mensaje no se lee ni se guarda. Desglose en `readErrorByName`.
  - `snapshot()`: copia congelada con SOLO contadores (`totalSeen, readOk, skippedSensitive, tooLarge, readError, readErrorByName, rejectedDuplicates, rejectedInvalid`).
- Sin rutas, nombres, contenido, identificadores de sesion ni mensajes de error. Sin permisos, red ni APIs privadas.

### 13.3 Integracion
- `apps/extension/src/lib/folder-import.ts` (`toImportedFiles`): se mantiene la estructura y el resultado existente (`imported`, `notRead`, `totalSeen`) y se anade `ledger: LedgerSnapshot`. Cada archivo se registra en su punto real de resultado: `skipped_sensitive` (antes de leer), `too_large` (`size > MAX_READ_BYTES`, sin leer), `read` **solo despues** de que `text()`/`arrayBuffer()` termina con exito, y `read_error` en el `catch` (ahora `catch (e)`) pasando el error solo para clasificar su nombre. Un archivo inventariado pero no leido NO cuenta como `read`. El bucle sigue tras un error (comprobado). Limite de 5 MiB sin cambios (probado: 5 MiB exactos se leen, +1 byte es `too_large`).
- `apps/extension/src/entrypoints/diagnostics/main.ts`: una linea minima y temporal de contadores en la tarjeta T06 (`#ledger-line`: "Ledger de lectura: vistos N = leidos ... (invariante OK)"), que tambien comprueba `ledger.totalSeen === totalSeen`. Es solo diagnostico de integracion; la interfaz definitiva de resultados es de la TAREA 4.
- **No cambiado:** parsers/adaptadores, `summary.ts`, `report.ts` (esquema JSON; el ledger NO se exporta todavia, comprobado por prueba), veredictos, permisos, CSP, red, dependencias, `path-budget.ts`, `path-check.ts`.

### 13.4 Archivos
| Fichero | Cambio |
|---|---|
| `apps/extension/src/lib/import-ledger.ts` | Nuevo |
| `apps/extension/src/lib/folder-import.ts` | Modificado (ledger en `toImportedFiles`) |
| `apps/extension/src/entrypoints/diagnostics/main.ts` | Modificado (linea minima de contadores) |
| `apps/extension/test/unit/import-ledger.test.ts` | Nuevo (38 pruebas) |
| `apps/extension/test/unit/import-ledger-flow.test.ts` | Nuevo (15 pruebas; flujo real `toImportedFiles`) |
| `apps/extension/test/dom/diagnostics-ledger.test.ts` | Nuevo (3 pruebas, jsdom) |
| `docs/phase-0/R-RUTAS-PROGRESS.md` | Actualizado |
Pruebas existentes: sin modificar ni eliminar.

### 13.5 Pruebas anadidas (56) y cobertura de los 12 puntos pedidos
1 cuatro estados; 2 invariante tras cada registro y deteccion de snapshot incoherente; 3-4 conteo unico y duplicados rechazados (sin cambiar el resultado final); 5-6 clasificacion en lista permitida y `other` (errores genericos, valores no-Error, `QuotaExceededError`, nombres con otra capitalizacion, getter hostil); 7 limite de 5 MiB; 8 sensible (no se invoca `text()`/`arrayBuffer()`); 9-10 siete archivos con resultados distintos y continuidad tras errores; 11 privacidad (ni rutas, nombres, contenido ni mensajes; solo claves permitidas); 12 indices/resultados invalidos, vacio, extremos, desorden, inmutabilidad y determinismo. Integracion con el flujo real: `toImportedFiles` y fixture sintetico (9 = 7 leidos + 2 sensibles, coherente con "2 no leidos por la UI") y la pagina completa en jsdom (leido/sensible/error). **Comprobacion de sensibilidad (mutacion):** registrar `read` antes de leer hace fallar 9 pruebas; con el codigo correcto pasan las 18 de integracion.

### 13.6 Validacion ejecutada (Linux 6.18, Node v22.23.5, npm 10.9.9; automatica; navegador simulado)
| Comando | Resultado |
|---|---|
| `npm run check` | exit 0; **17 ficheros, 307/307 pruebas** (251 + 56 nuevas); typecheck raiz y extension correctos |
| `npm run check:ext` | exit 0; builds Chrome y Firefox correctos; **25/25**; `web-ext lint` 0 errores, 0 avisos, 0 notificaciones |
| `npm audit` | **0 vulnerabilidades** (exit 0) |
| Manifiestos de builds regenerados vs originales | Identicos (permisos y CSP sin cambios) |
**En Windows no se ha ejecutado nada en esta tarea.** No se ha probado Chrome ni Firefox. Los builds se regeneraron solo para `check:ext` y se restauraron los originales: no forman parte de la entrega; hay que regenerarlos con `npm run build:ext`.

### 13.7 Limitaciones pendientes
- El ledger refleja la lectura de la extension (`File.text()`/`arrayBuffer()`), no archivos que el navegador no llego a enumerar (omision silenciosa de Firefox): eso lo cubre el recuento externo (TAREA 5), no esta implementado.
- Un fallo al acceder a `size`/`webkitRelativePath` de un `File` (fuera del `try` existente) seguiria detiendo `toImportedFiles` como antes; no se reescribio el importador. No se considera realista con objetos `File`, pero no esta cubierto.
- El ledger no se exporta ni alimenta veredictos (TAREAS 4 y 6). Los parsers tienen su propio recuento de sensibles (`skippedSensitive` del adaptador) y no se han unificado.
- Los indices por archivo existen solo en memoria durante la importacion.

### 13.8 Validacion manual pendiente (Windows, Chrome y Firefox)
1. `npm run build:ext`, recargar la extension.
2. Importar el fixture `tree`: la linea "Ledger de lectura" debe indicar vistos 9 = leidos 7 + sensibles omitidos 2 + demasiado grandes 0 + errores de lectura 0 (invariante OK), coherente con los 2 "no leidos por la UI" ya vistos en Chrome.
3. Repetir con la ruta larga en Chrome y Firefox y anotar los contadores (si Firefox omite un archivo, el ledger no lo vera: vistos sera 8, igual que `totalFilesSeen`).
4. Si aparece algun error de lectura, anotar solo las cifras (la categoria no se muestra en esta tarea).

### 13.9 Ultimo punto seguro
Base rev2 + TAREAS 1, 2, 2-CORRECCION y 3 (Linux). Siguiente: TAREA 4 solo tras autorizacion.

## 14. TAREA 4A — Motor de resultados y veredictos (registro retroactivo)

- Estado: **completada y validada** en la version principal de referencia (ZIP `proyecto-v0.2.2-estructura.zip`, SHA-256 `49f3142a…351d`).
- Archivos: `apps/extension/src/lib/import-results.ts`, `apps/extension/test/unit/import-results.test.ts` (y tests DOM de motor ya presentes en la base).
- Interfaces: usa `LedgerSnapshot` real (`readOk`, `skippedSensitive`, `tooLarge`, `readError`, …). **No existe `snapshot.counts`.**
- Veredicto automatico: `fail` | `incomplete` | `unverified` | `info` (via `kind`); `status` de UI es `fail` | `info`. **Nunca `pass` automatico.**
- `effectiveVerdict`: PASS manual no sobrescribe FAIL automatico.
- Nivel M (manual Windows/Chrome/Firefox): no declarado en este registro.
- **Nota expresa:** un respaldo anterior denominado `respaldo-version-actual-TAREA4A` contenia un **borrador incorrecto** de `import-results.ts` y **no representa** el estado final validado. No usarlo como punto de retorno.

## 15. TAREA 4B — Integracion del motor de veredictos en T06

- Estado: **implementada en copia de trabajo** a partir del ZIP de referencia (no sobre la carpeta principal de Windows del usuario).
- Alcance: solo T06. Separacion de ejes automatico / manual / efectivo. Persistencia ampliada solo para T06. JSON publico sin claves internas.
- Archivos nuevos: `verdict-state.ts`, `verdict-state.test.ts`, `diagnostics-verdicts-page.test.ts`, `diagnostics-verdicts-legacy.test.ts`, `diagnostics-report-compat.test.ts`.
- Archivos modificados: `main.ts` (diagnosticos), `R-RUTAS-PROGRESS.md`.
- No modificados: `import-results.ts`, `import-ledger.ts`, `folder-import.ts`, `report.ts`, `summary.ts`, permisos, CSP, dependencias, tests existentes.
- n/a de T06 deshabilitado («No disponible para T06 en 4B»).
- Sin TAREA 5: desde la UI no hay `externalFiles`; resultados alcanzables en pagina: fail / incomplete / unverified.
- Validacion manual en Chrome/Firefox Windows: **pendiente del usuario**.

## 16. TAREA 4B.1 — Cierre de integracion, restauracion y cobertura (T06)

- Estado: **parche preparado; NO validado por el usuario.** `npm run check`, `npm run check:ext` y `npm audit` **no se han ejecutado** sobre el repositorio completo (la entrega se preparo con un ZIP de contexto parcial). Ver la nota de entrega para el detalle de lo que si se ejecuto.
- Alcance: solo T06 y su cobertura. Sin TAREA 5. Sin cambios en el contrato JSON publico, `report.ts`, `import-results.ts`, dependencias, permisos ni CSP.
- `main.ts`: al descartar un registro T06 invalido/parcial en la restauracion se muestra un aviso visible en la tarjeta T06 (`#notice-t06`, texto fijo, sin rutas ni detalles internos); se conserva el `console.warn` generico; el aviso se oculta al iniciar una nueva importacion.
- Pruebas nuevas en pagina real (jsdom, controles reales, storage simulado): `too_large`, edicion de notas, fixture sintetico 9/9 y 8/9, excepcion en el procesamiento (mock de `parseClaudeCoworkImport` + stub de `alert`), restauracion legacy/nueva/invalida, y contrato publico leido del `<pre>` del informe (`refreshReport()` -> `buildReport()`).
- Soporte de pruebas nuevo: `apps/extension/test/dom/page-harness.ts` (no es un test).
- Nota: `buildReport()` vive en `main.ts`, no en `report.ts` (que solo contiene tipos y `TEST_DEFS`); el test de compatibilidad lee el informe real desde la pagina sin exportar funciones nuevas.
- Validacion manual en Chrome/Firefox: **no realizada**.

## 17. TAREA 5 — Recuento externo en T06 (parte 1) y cierre de las pruebas de 4B.1

### 17.1 4B.1: causa del fallo de pruebas
- Sintoma: `npm run check` con 18 pruebas fallidas en `diagnostics-verdicts-legacy`, `diagnostics-verdicts-page` y `diagnostics-report-compat`; solo la primera de cada fichero pasaba.
- Causa (demostrada: corregida la causa, 400/400): `wxt/browser` esta externalizado; `vi.resetModules()` no lo reevalua y `browser` queda atado al `chrome` del primer test. Los siguientes leian/escribian el storage del primero.
- Correccion solo en pruebas (`page-harness.ts`, `diagnostics-verdicts-page.test.ts`). Codigo de produccion de 4B.1 sin cambios.

### 17.2 Alcance implementado
- Solo UI + integracion en `main.ts`; `import-results.ts`, `verdict-state.ts`, `report.ts`, `import-ledger.ts`, `folder-import.ts`, permisos, CSP y dependencias **sin cambios**.
- Entrada: dos campos de texto (archivos, errores) y "Aplicar recuento externo". Vacio en archivos = sin recuento (unverified); vacio en errores = 0 solo si hay recuento; no entero >= 0 = unverified (entrada invalida).
- Efecto: recalcula el automatico con la comparacion real (count_matches / count_mismatch / unverified); mismatch = FAIL automatico; reinicia el manual; PASS manual nunca oculta FAIL automatico.
- Privacidad: el recuento no se persiste ni se exporta (comprobado por prueba).
- La UI explica que el comando validado no esta incorporado, que solo Windows PowerShell 5.1 se probo y que PowerShell 7 no.

### 17.3 Pendiente
1. **Comando literal de la fase A**: aportarlo (historial) o aceptar "no recuperado". No se ha escrito ningun comando.
2. Validacion manual Windows (Chrome y Firefox): importar el `tree` (9) y aplicar 9/0 (esperado info), 9 con una carpeta omitida (esperado FAIL), errores > 0 (unverified); y con la ruta larga.
3. Decidir si el recuento debe exportarse al informe JSON (hoy NO) y la interfaz definitiva de resultados.
4. `npm run test:ext` y `check:all` completos sobre el repositorio entero (el ZIP de contexto carecia de `apps/extension/test/build/`).

## 18. Cierre de la TAREA 5 (v0.2.4) y definicion de la TAREA 6

### 18.1 Resultados de validacion de v0.2.3 (informados por el usuario, Windows; nivel M)
- Automatica: `npm ci`, `npm run check` (25 archivos, 413 pruebas, typecheck) y `npm run test:ext` (25 pruebas en `builds.test.ts`, `chrome-mv3` y `firefox-mv3`) **en verde**. No informados: `lint:ext`, `npm audit`, `check:all` completo.
- Manual (recuento externo en T06): `9/0` -> `info` (con aclaracion de que no prueba lectura correcta); discrepancia (8 entregados frente a `9/0`) -> FAIL automatico, no ocultable por PASS manual; errores > 0 (`9/1`) y entradas invalidas o vacias -> `unverified`; el recuento solo vive en memoria (ni `storage` ni JSON publico).
- Detalle y limites de la evidencia: `resultados-manuales-0.4.md`, seccion 7.

### 18.2 Decisiones firmes que cierran la TAREA 5
1. **Comando PowerShell de la fase A: NO RECUPERADO.** Documentado asi en `faseA-validacion-comando-recuento.md` (seccion 6) y en la nota de la UI. No se ofrece ningun comando como validado hasta contar con el texto literal.
2. **El recuento externo NO se exporta**: vive solo en memoria; no entra en `storage`, ni en el JSON publico (`report.ts` sin cambios), ni en el portapapeles. Reabrir esta decision exige peticion expresa.

### 18.3 Que queda exactamente para cerrar T06, R-RUTAS y aprobar el hito 0-B
**T06** (no se cierra aun):
1. Repetir T06 con la **ruta larga real** (264 caracteres) en Chrome y Firefox con las capas activas (aviso de ruta + ledger + recuento externo) y registrar el resultado. Criterio: ninguna importacion incompleta se presenta como correcta.
2. Veredicto manual final de T06 en ambos navegadores, tras (1).

**R-RUTAS** (ademas de T06): **P11** (misma ruta larga en Firefox y Chrome, comparando longitudes, no rutas) y **P5** (version exacta de Firefox; reconfirmar Chrome); aprobacion expresa del usuario. Mecanismo del fallo: sigue **no demostrado** (no se afirma causa).

**Actualizacion v0.2.9 (ver seccion 23): hito 0-B aprobado condicionalmente; las decisiones 14.1, 14.2, 14.3, 15 y 11 estan tomadas; T06, R-RUTAS, P1, P3-P7 y P11 siguen abiertos.**

**Actualizacion v0.2.8 (estado punto por punto; ver seccion 22):** T06 ruta larga real en Chrome y Firefox: **pendiente**. Veredicto manual final de T06: **pendiente**. P11: **pendiente**. P5: **pendiente**. Aprobacion expresa: **pendiente**. P9: **satisfecho** (v0.2.7, Windows PowerShell 5.1). P1, P3, P4, P6, P7: **pendientes**. Decisiones 14.1, 14.2, 14.3, 15 y opcion de la seccion 11: **sin tomar** (opciones en `plantilla-cierre-0B.md`). Mecanismo del fallo: **no demostrado**.

**Hito 0-B** (ademas de lo anterior), de `hito-0B-informe-cierre.md` seccion 5:
- **P1** estado por prueba (T01-T11, P01) en Chrome y Firefox; **P7** T10/T11 (0 peticiones) explicitos; **P6** JSON de diagnostico de cada navegador (recomendado); **P3** y **P4** (T04 y T09 en Firefox), sin dato.
- **P9** parcial: faltan `lint:ext`, `npm audit` y `check:all` en Windows. *(Superado en v0.2.8: satisfecho con v0.2.7, cada comando por separado.)*
- Decisiones del usuario aun sin tomar (seccion 14 del informe): alcance de Cowork/Claude Code (14.1), ADR-0004 abierta (14.2), limite de 5 MiB sin ADR (14.3), fuente canonica de numeracion de fases (seccion 15) y elegir la opcion A/B/C de la seccion 11.
- No bloquean: P8 (Zen), P10 (licencias, tarea 0.8).
No se da por aprobado el hito 0-B ni por cerrado T06 o R-RUTAS en esta entrega.

### 18.4 TAREA 6 - Privacidad de las salidas publicas de la importacion (regla 2.5)
**Por que esta tarea.** Es la siguiente pendiente ya registrada (seccion 3.5: `sessionIds` en el informe contradice la regla 2.5) y es el ultimo requisito de privacidad de R-RUTAS antes de pasar a esquema neutral/empaquetado. No salta a `packages/handoff`/`export` (siguen placeholders) ni a `CONTINUAR.md`.

| Paso | Contenido | Estado |
|---|---|---|
| 6.1 | Version publica del resumen: `sessionIds` reales no se muestran ni se exportan (`toPublicImportSummary`); el fixture sintetico `local_s1` se conserva para que `compareWithSynthetic` siga funcionando | **Implementado (Linux), v0.2.4** |
| 6.2 | Inventario y auditoria de TODAS las salidas publicas (resultado en pantalla, informe JSON, `storage`, portapapeles, descarga JSON, ZIP de prueba, `console`, `alert`) con prueba de canario por salida. Revisar tambien: notas libres del usuario (`note`, que se persisten y exportan: decidir si se avisa), `userAgent`/`platform` del informe, `lastPing.instanceId` | Pendiente |
| 6.3 | Documentar la politica en `privacy.md` y `threat-model.md` (salidas publicas = solo recuentos) | `privacy.md` punto 8 hecho; `threat-model.md` pendiente |

**Archivos que toca:** `apps/extension/src/lib/summary.ts`, `apps/extension/src/entrypoints/diagnostics/main.ts`, tests en `apps/extension/test/{unit,dom}/`, `docs/privacy.md`, `docs/threat-model.md`. **No toca:** `import-results.ts`, `verdict-state.ts`, `import-ledger.ts`, `folder-import.ts`, parsers, permisos, CSP, dependencias, contrato `claude-handoff-diagnostics/1` (misma forma; solo cambia el valor de `sessionIds`).

**Criterios de aceptacion de la TAREA 6:**
1. Con una carpeta con identificadores y nombres reconocibles (canario), ningun canario aparece en pantalla, informe JSON, `storage`, `alert` ni `console` (6.1: pantalla, informe, storage y alert; `console` y portapapeles en 6.2).
2. Los recuentos (`sessions`, `totalFilesSeen`, etc.) se conservan.
3. El fixture sintetico sigue reconocido y `T06` sigue dando los mismos veredictos.
4. Cada salida publica nueva o existente tiene su prueba de canario; el contrato JSON conserva su forma.
5. Mutacion: reintroducir la fuga hace fallar al menos una prueba.
6. `npm run check`, `check:ext` y `audit` en verde; validacion manual en Chrome y Firefox (importar una carpeta con id no sintetico y revisar el JSON copiado).

### 18.5 Paso 6.1 - implementado en v0.2.4 (Linux, Node 22.23.5; navegador simulado)
- `summary.ts`: `toPublicImportSummary(summary, comparison)`: `sessionIds` vacio salvo `comparison.applicable`; copia, no muta.
- `main.ts`: `lastImport.summary` guarda la version publica; la pantalla y `buildReport` usan solo esa; nota nueva en el informe sobre `sessionIds`; texto de la UI del comando actualizado a "NO RECUPERADO".
- Pruebas nuevas (6): `summary-public.test.ts` (4) y `diagnostics-privacy-canary.test.ts` (2). Mutacion comprobada: usar el resumen sin sanear hace fallar la prueba de canario.
- Resultado: `npm run check` exit 0; **27 archivos, 419 pruebas**.
- Tambien en Linux: `npm run build:ext` exit 0 (builds regenerados con la UI nueva; el bundle contiene el texto "NO RECUPERADO"), `npm run lint:ext` 0 errores / 0 avisos / 0 notificaciones, `npm audit` 0 vulnerabilidades.
- No ejecutado: Windows, Chrome, Firefox; `test:ext` (mi copia no incluye `apps/extension/test/build/`: debe ejecutarse en tu Windows; si el ZIP se extrae en carpeta nueva, copia ese directorio desde tu base).

## 19. TAREA 6.2 - Auditoria de salidas publicas (v0.2.5; Linux, Node 22.23.5; navegador simulado)

### 19.1 Que se hizo
- Inventario por `grep` de sumideros: 19 superficies (S-01..S-19) en `auditoria-salidas-publicas-6.2.md`, con veredicto, control y canario por superficie.
- Hallazgos F1-F9 (misma auditoria). Corregidos: errores crudos en `alert`/`console`/detalles del informe (F1-F5), rutas absolutas en CLI (F7). Mitigado: notas libres (F6). Abiertos: T06 legacy (F8), higiene del repo (F9).
- Codigo: `lib/public-output.ts` (nuevo, puro), `main.ts` (sumideros y `publicTests()`), `tools/package-release.mjs`, `tools/gen-fixtures.mjs`. Contrato `claude-handoff-diagnostics/1` sin cambios de forma (solo 1-2 frases mas en `notes[]`).
- NO tocado: `import-results.ts`, `verdict-state.ts`, `import-ledger.ts`, `folder-import.ts`, parsers, permisos, CSP, dependencias, `packages/handoff`, `packages/export`.

### 19.2 Decisiones abiertas (necesito tu respuesta)
D1 notas libres (omision aproximada de rutas al exportar), D2 T06 legacy, D3 `alert` sin mensaje original (revierte una aserción de 4B.1 A.4), D4 `.bak` y ruta historica. Detalle en la auditoria, seccion 3.

### 19.3 Pruebas (54 nuevas; total 33 archivos / 473 en `npm run check`; `test:ext` 33)
`unit/public-output` (26), `dom/diagnostics-public-surfaces` (20), `dom/diagnostics-public-errors` (3), `unit/content-background-privacy` (1), `unit/background-privacy` (1), `tests/tools-output-privacy` (3), y `build/builds-privacy` (8, en `test:ext`). Una prueba existente cambio de aserción (D3).
Mutacion: `node tools/mutation-6-2.mjs` -> 14/14 detectadas, ficheros restaurados.

### 19.4 No ejecutado
Windows, Chrome, Firefox; mutacion de sourcemaps (S-15) a mano; T06 con ruta larga real; cierre de T06/R-RUTAS/hito 0-B.

## 20. Cierre de decisiones de la TAREA 6.2 y TAREA 6.3 (v0.2.6; Linux, Node 22.23.5; navegador simulado)

### 20.1 Validacion de v0.2.5 informada por el usuario (Windows/PowerShell; nivel M)
`npm ci`, `npm run check` (33 archivos, 473 pruebas), `npm run build:ext`, `npm run test:ext` (33) y `node tools/mutation-6-2.mjs` (14/14) en verde. Comprobado en el navegador: `sessionIds` sale `[]` y una ruta en una nota se exporta como `[ruta omitida]`. No informados: navegador y version concretos, `lint:ext`, `npm audit`, consola.

### 20.2 Decisiones cerradas
D1 mantener omision aproximada solo al exportar; D2 T06 antiguo -> frase fija al exportar; D3 mantener `Error (categoria: ...)`; D4 borrar `.bak` y revisar residuos. Detalle y aplicacion: `auditoria-salidas-publicas-6.2.md`, seccion 3.

### 20.3 Cambios (v0.2.6)
`public-output.ts` (`legacyT06Detail`), `main.ts` (`publicTests()`), `diagnostics-report-compat.test.ts` (aserto D2), pruebas nuevas en `diagnostics-public-errors`, `public-output` y `tests/repo-hygiene.test.ts`, `tools/mutation-6-2.mjs` (M15), `threat-model.md` (6.3), `privacy.md`, auditoria, CHANGELOG, README, REPRODUCIR. `.bak` eliminado. Sin cambios en permisos, CSP, dependencias, `import-results`, `verdict-state`, `import-ledger`, `folder-import`, parsers, `packages/handoff` ni `packages/export`.

### 20.4 Resultados (Linux)
`npm run check:all`: 34 archivos / 478 pruebas; `test:ext` 33; `lint:ext` 0 errores; `npm audit` 0 vulnerabilidades; mutacion 15/15 y ficheros restaurados.

### 20.5 Abierto
(Actualizado en la seccion 21: D5 y `threat-model.md` resueltos.) Validar v0.2.6 en Windows; T06 con ruta larga real, P11, P5 y el resto de 18.3; hito 0-B sin aprobar.

## 21. Cierre de D5 y aprobacion de `threat-model.md` (v0.2.7; Linux, Node 22.23.5; navegador simulado)

### 21.1 Validacion de v0.2.6 informada por el usuario (Windows PowerShell 5.1; nivel M)
`npm ci`, `npm run check` (34 archivos, 478 pruebas), `npm run build:ext` (Chrome y Firefox), `npm run test:ext` (33), `npm run lint:ext` (0 errores), `npm audit` (0 vulnerabilidades) y `node tools/mutation-6-2.mjs` (15/15) en verde. No informados: navegador y version concretos, comprobacion manual de D2.

### 21.2 Decisiones y aprobaciones
- **D5 aprobada**: al exportar/copiar, el `detail` de T01-T05, T07-T11 y P01 restaurados de `storage` con formato previo a 6.2 se sustituye por una frase fija con el estado (lista cerrada), con redaccion de rutas y sin alterar pantalla ni `storage`.
- **`threat-model.md` (6.3) aprobado** como modelo de amenazas del alcance actual (esqueleto 0.4, S-01..S-19, D1-D5, `privacy.md` 8-9). Sin adelantar `packages/handoff` ni `packages/export`.

### 21.3 Cambios (v0.2.7)
`public-output.ts` (`STORAGE_FORMAT`, `D5_IDS`, `isLegacyD5Record`, `legacyD5Detail`), `main.ts` (`legacyIds`, marca `fmt` en `persist()`, `setResult(..., {keepLegacy})`, `publicTests()`), pruebas (`diagnostics-legacy-d5.test.ts` nueva, 16; +4 en `public-output.test.ts`; lista de claves de [S-12] con `fmt`), `tools/mutation-6-2.mjs` (M15 reajustada al nuevo codigo; M16-M18), `threat-model.md`, auditoria (F10, D5), `privacy.md`, CHANGELOG, README, REPRODUCIR. **Cambio de `storage`:** clave `fmt: "6.2"` en cada registro de `results[]` que escribe esta version (excepto T06, que usa `legacy`, y los antiguos sin tocar). Sin cambios en permisos, CSP, dependencias, `import-results`, `verdict-state`, `import-ledger`, `folder-import`, parsers, `packages/handoff` ni `packages/export`.

### 21.4 Resultados (Linux)
`npm run check`: 35 archivos / 498 pruebas; `build:ext` (Chrome y Firefox); `test:ext` 33; `lint:ext` 0 errores, 0 avisos; `npm audit` 0 vulnerabilidades; mutacion 18/18 y ficheros restaurados.

### 21.5 Abierto
Validar v0.2.7 en Windows; T06 con ruta larga real, P11, P5 y el resto de 18.3; hito 0-B sin aprobar.

## 22. v0.2.8 - Solo documentacion: evidencia de v0.2.7 en Windows (8 dic 2026)

### 22.1 Validacion de v0.2.7 informada por el usuario (Windows PowerShell 5.1; nivel M)
Paquete `claude-handoff-v0.2.7-6-2-D5-threat-model-aprobado.zip`, SHA-256 `CE7AF569383FC72EFCA97EA6269514819B0E992D7F43D1328849AE51FD6014CB`. `npm ci` (476 paquetes) y `npm audit` (0 vulnerabilidades); `npm run check` (typecheck raiz y `apps/extension` con WXT 0.21.5, 35 archivos / 498 pruebas); `npm run build:ext` (`chrome-mv3` 71,72 kB; `firefox-mv3` 71,91 kB); `npm run test:ext` (2 archivos / 33 pruebas); `npm run lint:ext` (0/0/0); `node tools/mutation-6-2.mjs` (18/18, ficheros restaurados). Comprobacion manual previa, sobre v0.2.5: `sessionIds: []` y ruta en nota -> `[ruta omitida]`. No informados: `env-report`, `check:all` como comando unico, navegador y versiones, comprobacion manual de D2/D5 sobre v0.2.7.

### 22.2 Cambios (v0.2.8)
Solo documentacion y la version de `package.json`: `hito-0B-informe-cierre.md` (seccion 17), `resultados-manuales-0.4.md` (seccion 8), `riesgo-rutas-largas.md` (seccion 8), ADR-0008 (actualizacion), esta seccion y 18.3, README, REPRODUCIR, CHANGELOG y `plantilla-cierre-0B.md` (nuevo). Sin cambios en codigo, pruebas, dependencias, permisos, CSP ni builds.

### 22.3 Estado
R-RUTAS **critico y abierto**; T06 **sin cerrar**; hito 0-B **sin aprobar**; tarea 0.5 **no iniciada**. P9 satisfecho.

### 22.4 Abierto
Lo listado en 18.3 (actualizado), mas las decisiones 14.1-14.3, 15 y 11.

## 23. v0.2.9 - Solo documentacion: cierre condicional del hito 0-B (8 dic 2026)

### 23.1 Entrada
Plantilla `plantilla-cierre-0B.md` rellenada por el usuario (transcripcion: `cierre-0B-respuestas-usuario.md`). Todos los datos de T06 con ruta larga real, R-RUTAS, estado por prueba, P7, P6, P3 constan `no hecho`; P11 y P4 `no se`. Chrome 158.0.8127.108 (estable); Firefox: **Zen 1.25.1b (temporal), no Firefox estable**.

### 23.2 Decisiones y aprobaciones
- 14.1 = A (ADR-0010), 14.2 = A (nota en ADR-0004), 14.3 = A (ADR-0009), 15 = B (ADR-0011), 11 = B (cierre condicional).
- Aprobacion expresa: hito 0-B segun la opcion 11 = B: **si**. Cierre de T06: **no**. Cierre de R-RUTAS: **no**.

### 23.3 Estado
Hito 0-B **aprobado condicionalmente** (evidencia global R; no se ha promovido ningun R a M). T06 **sin cerrar**. R-RUTAS **critico y abierto** (mecanismo no demostrado). Tarea 0.5 **no iniciada**; su alcance no esta aprobado.

### 23.4 Abierto (arrastrado a 0.5/0.6)
T06 ruta larga real con capas activas y veredicto manual; R-RUTAS (aprobacion expresa); P11; P1; P7; P3; P4; P5 (version de Firefox estable); verificacion en Firefox estable; P6 (recomendado); 14.4 (CSP y script de contenido en 0.5); medicion de `MAX_READ_BYTES` y de la fuente canonica de Cowork con sesiones reales (0.6); alineacion de `permisos.md` (Fase 5/6). Detalle: `hito-0B-informe-cierre.md` seccion 18.4.

### 23.5 Cambios (v0.2.9)
Solo documentacion y la version de `package.json`: informe de cierre (secciones 14.x, 15 y 18), `resultados-manuales-0.4.md` (9), `matriz-compatibilidad.md` (5), `diferencias-navegadores.md`, `riesgo-rutas-largas.md` (9), ADR-0004/0005/0008 (notas), ADR-0009/0010/0011 (nuevos), `architecture.md`, `cierre-0B-respuestas-usuario.md` (nuevo), esta seccion, README, REPRODUCIR y CHANGELOG. Sin cambios en codigo, pruebas, dependencias, permisos, CSP ni builds.

## 23. Cierre declarado por el usuario (2026-12-09, con v0.3.1)
El usuario informa de que el flujo con ruta larga real de **264 caracteres** se comprobo y funciona correctamente, y da **T06 y R-RUTAS por resueltos y cerrados**. Registro: nivel M **atribuido al usuario**; no se aportaron navegador, version, capa de rutas ni recuento observado, y no se han reconstruido. El codigo relacionado con rutas no ha cambiado entre v0.2.9 y v0.3.2. Las secciones anteriores de este documento son historicas y no se reescriben.

## 24. v0.3.3 - Registro de cierre y estado (2026-12-09)
- **R-RUTAS: CERRADO segun el usuario** (T06 con ruta larga real de **264 caracteres** comprobada y correcta; atribucion al usuario, nivel M atribuido). **T06: CERRADO** en las mismas condiciones. Las cabeceras de este documento (primeras lineas, "CRITICO - ABIERTO", "sin cerrar") son **historicas** y no se reescriben: manda esta seccion y la 23 (cierre declarado).
- Datos de la ejecucion **no aportados** (no se inventan): navegador y version exactos de la ejecucion de 264 caracteres, SO/capa de rutas, recuento observado. Para auditoria, si el usuario los recuerda, anotarlos aqui: `________`.
- Contexto nuevo informado: **Firefox estable 162.0 (64-bit)** valido la sonda 0.5 (0.5-M6 / P4 cubierto, informe `ok`). Eso no es una repeticion de T06: no se infiere que la ruta larga se comprobara en esa version.
- Codigo de rutas (`path-budget`, `path-check`, capas 1-3): **sin cambios** entre v0.2.9 y v0.3.3.
- El mecanismo del fallo original **sigue sin demostrarse** (se cierra por comprobacion del usuario, no por causa raiz). Las tres capas (prevencion, recuento externo, estados explicitos) siguen activas y son la defensa si reaparece.
- Siguiente: tarea 0.6 bloqueada por falta de sesiones `.jsonl` locales en el Windows del usuario (`protocolo-0.6.md`, "Estado v0.3.3"). Fase 2 basica conectada a la UI en esta version (`CHANGELOG.md`).
