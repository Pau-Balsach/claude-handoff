# R-RUTAS - Riesgo: rutas largas en Windows e importacion manual de carpetas

Registro creado en v0.2.2 (solo documentacion). Estado del riesgo: **CRITICO - ABIERTO**.
Estado de T06: **sin cerrar**. Estado del hito 0-B: **sin aprobar**.
Niveles de evidencia: ver `resultados-manuales-0.4.md` (A, M, R, P, X). Aqui "M" significa resultado explicito informado por el usuario para esa prueba.

## 1. Que ocurrio
Al ejecutar T06 (importacion manual de `fixtures/synthetic/claude-cowork/tree`, 9 ficheros) con la carpeta en su ubicacion original, T06 **fallo** en Chrome y en Firefox.

- Fichero afectado (ruta relativa dentro de la carpeta importada): `cli-1/subagents/sub-1.jsonl` (50 bytes).
- El fichero **existe en disco**: se comprobo con PowerShell usando el prefijo de ruta larga `\\?\`.
- Longitud de la ruta completa del fichero: **264 caracteres**. Longitud de la carpeta `tree`: **132 caracteres**.
- Al copiar el fixture a una ruta corta, T06 **paso** en ambos navegadores.

| Navegador | Ruta corta | Ruta larga | Observacion con ruta larga | Nivel |
|---|---|---|---|---|
| Chrome | PASS | **FAIL** | Error visible `NotFoundError: A requested file or directory could not be found at the time an operation was processed.`; `notReadByUi` paso de 2 (esperado) a 3 | M |
| Firefox | PASS | **FAIL** | **Omision silenciosa**: `totalFilesSeen` = 8 en vez de 9, sin error visible | M |

Ademas, con ruta corta la entrega de carpetas ocultas (`.claude/`, `.audit-key`) se comprobo correcta en ambos navegadores (esto responde la duda de P2 solo para ese caso).

## 2. Que NO esta demostrado
- **El mecanismo interno exacto.** La explicacion mas probable es un problema entre las rutas largas de Windows y el acceso a ficheros desde el navegador, pero **no es una causa demostrada**. No se debe presentar como tal.
- Que la ruta larga usada en Firefox fuese **exactamente la misma** que en Chrome (pendiente **P11**).
- La **version exacta de Firefox** usada (pendiente, P5).
- Que el umbral de 260 caracteres (limite clasico de Windows) o el de 240 (preventivo, ver ADR-0008) sea el que gobierna el fallo: no se ha medido ningun umbral.
- Comportamiento en otros sistemas, versiones de Windows, configuraciones de rutas largas habilitadas, Zen o PowerShell 7.

## 3. Por que es critico
- Firefox puede **omitir ficheros sin avisar**: una importacion incompleta se vera como correcta. Eso contradice el principio del proyecto de no presentar una reconstruccion parcial como completa.
- Las sesiones reales de Claude Code y Cowork viven en rutas profundas y ocultas, donde las rutas largas son mas probables.
- Los 133 + 25 tests automaticos **no lo detectaron**: usan ficheros de disco en Linux y un DOM simulado, no el selector de carpetas de un navegador en Windows.

## 4. Direccion tecnica aprobada (no implementada)
Tres capas, aprobadas como direccion en `docs/decisions/0008-completitud-importacion-manual.md`:
1. Prevencion: estimar la longitud de ruta y avisar (umbral preventivo provisional de 240).
2. Recuento externo: comando PowerShell copiable; el usuario introduce el recuento (ver `faseA-validacion-comando-recuento.md`).
3. Estados explicitos: `unverified`, `count_matches`, `count_mismatch`.

**Nada de esto esta implementado en v0.2.2.** La implementacion requiere una fase nueva con su propia aprobacion (propuesta futura: v0.2.3).

## 5. Mitigacion provisional para quien pruebe hoy
Trabajar desde una ruta corta (por ejemplo `C:\ch`). Es una recomendacion practica, **no** una garantia de compatibilidad.

## 6. Pendientes para poder cerrar R-RUTAS (ninguno hecho)
| ID | Pendiente |
|---|---|
| P11 | Confirmar que la ruta larga usada en Firefox era exactamente la misma que en Chrome |
| P5 | Registrar la version exacta de Firefox (y confirmar la de Chrome) |
| - | Implementar y probar las tres capas (fase futura, con aprobacion previa) |
| - | Repetir T06 con ruta larga y con ruta corta tras la implementacion, en ambos navegadores |
| - | Aprobacion expresa del usuario |

Este documento **no cierra** R-RUTAS ni T06.

## 7. Actualizacion v0.2.4 (8 dic 2026) - sigue CRITICO Y ABIERTO
- Las tres capas de la direccion tecnica estan **implementadas** (v0.2.3): prevencion de ruta (TAREA 1-2), recuento externo y estados `unverified` / `count_matches` / `count_mismatch` (TAREA 5), mas el ImportLedger (TAREA 3) y los veredictos T06 (TAREAS 4A, 4B, 4B.1). Validadas **automaticamente** en Windows (`npm ci`, `check`, `test:ext`) y **manualmente** en la UI para los casos de recuento (nivel M, ver `resultados-manuales-0.4.md`, seccion 7).
- **Esto no cierra R-RUTAS.** Queda pendiente repetir T06 con la **ruta larga real** (264 caracteres) en Chrome y Firefox con las capas activas y registrar el resultado, mas P11 y P5. Con el comando de recuento **NO RECUPERADO**, la capa 2 funciona como entrada manual de dos numeros, sin comando sugerido.
- Condicion de cierre propuesta (requiere tu aprobacion expresa): con la ruta larga real, **ningun navegador presenta una importacion incompleta como correcta**; es decir, o bien se importan los 9 ficheros, o bien la pagina informa claramente (aviso de ruta, `read_error` visible, o `count_mismatch`/FAIL tras aplicar el recuento).


## 8. Actualizacion v0.2.8 (8 dic 2026; solo documentacion) - sigue CRITICO Y ABIERTO
- Las tres capas siguen **implementadas** (v0.2.3-v0.2.4) y v0.2.7, que las contiene sin cambios, se valido **automaticamente** en Windows PowerShell 5.1 (nivel M): `check` 35/498, `test:ext` 33, `lint:ext` 0/0/0, `audit` 0, mutacion 18/18. Detalle: `hito-0B-informe-cierre.md` seccion 17 y `resultados-manuales-0.4.md` seccion 8.
- Esa validacion es **automatica**; no es T06 en un navegador con la ruta larga real. **No cierra R-RUTAS.**
- Pendiente (sin cambios): repetir T06 con la ruta larga real (264 caracteres) en Chrome y Firefox con las capas activas, P11 (misma ruta en ambos, comparando longitudes), P5 (versiones exactas) y aprobacion expresa. Condicion de cierre propuesta: la de la seccion 7 (ningun navegador presenta una importacion incompleta como correcta).
- Mecanismo del fallo: **no demostrado**.
- Para la prueba: plantilla en `docs/phase-0/plantilla-cierre-0B.md` (solo longitudes y contadores, nunca rutas).

## 9. Actualizacion v0.2.9 (8 dic 2026; solo documentacion) - sigue CRITICO Y ABIERTO
- El hito 0-B se aprobo **condicionalmente** (opcion B), **sin** aprobar el cierre de T06 ni de R-RUTAS (respuestas expresas del usuario: no / no). El riesgo se arrastra a 0.5/0.6.
- La plantilla registra `no hecho` en todos los datos de la repeticion de T06 con ruta larga real (264) y en la pregunta R-RUTAS; P11: `no se`; P5: Chrome 158.0.8127.108 registrada, Firefox estable sin version (solo Zen 1.25.1b, temporal). La ruta corta tampoco se repitio.
- Con la decision 14.1 = A (ADR-0010), Claude Code y Cowork entran en el MVP por importacion manual de rutas profundas y ocultas: **R-RUTAS esta en el camino critico del MVP**. Propuesta (no aprobada): repetir T06 con ruta larga real antes de iniciar la tarea 0.6.
- Condicion de cierre propuesta (sin cambios, requiere aprobacion expresa): con la ruta larga real, ningun navegador presenta una importacion incompleta como correcta. Mecanismo del fallo: **no demostrado**.

## 10. Actualizacion v0.3.3 (9 dic 2026) - CERRADO segun el usuario
- El usuario informa de que el flujo con la **ruta larga real de 264 caracteres** se comprobo y funciona correctamente, y declara **T06 y R-RUTAS resueltos y cerrados**. Se registra con esa atribucion (nivel M atribuido). No se aportaron navegador/version/capa de rutas/recuento de esa ejecucion; no se reconstruyen. Ver `R-RUTAS-PROGRESS.md` seccion 24.
- Las secciones 1-9 son **historicas** (estado "CRITICO - ABIERTO" a su fecha). Se conservan porque documentan el fallo original (Chrome: error visible; Firefox: omision silenciosa) y por que existen las tres capas.
- **Mecanismo del fallo: no demostrado.** El cierre es empirico. Las capas siguen implementadas y activas; sin cambios de codigo de rutas desde v0.2.9.
- P11 (misma ruta en ambos navegadores) sigue constando como pendiente en el encargo; Firefox estable ya identificado: **162.0 (64-bit)** (validacion de 0.5; ver `resultados-manuales-0.5.md` seccion 8).
