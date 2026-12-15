# Auditoria de salidas publicas (TAREA 6.2) - v0.2.7

Estado: **6.2 cerrada en cuanto a decisiones (D1-D4 aplicadas en v0.2.6; D5 aprobada y aplicada en v0.2.7, 8 dic 2026). `threat-model.md` (6.3) aprobado y vigente.** Automatica validada en Linux y en tu
Windows para v0.2.5 (`npm ci`, `check` 33/473, `build:ext`, `test:ext` 33, mutacion 14/14); comprobado a mano en el navegador que `sessionIds` sale `[]` y
que una ruta en una nota se exporta como `[ruta omitida]` (nivel M, informado por ti; navegador y version no indicados). v0.2.6 (D2, D4) validada por ti en Windows PowerShell 5.1 (`npm ci`, `check` 34/478, `build:ext`, `test:ext` 33, `lint:ext` 0 errores, `npm audit` 0, mutacion 15/15; nivel M). v0.2.7 (D5): Linux; pendiente en Windows.
Regla auditada: `R-RUTAS-PROGRESS.md` 2.5 y `privacy.md` puntos 6 y 8 (sin rutas, nombres de archivo, contenido, mensajes de
error completos, `sessionIds` reales, credenciales ni identificadores sensibles).

"Salida publica" = todo lo que el usuario puede copiar, descargar, capturar o pegar en un informe, mas los canales internos
y los artefactos distribuidos. El inventario se hizo con `grep` de sumideros (`console`, `alert`, `storage`, `clipboard`,
`createObjectURL`, `sendMessage`, `innerHTML`, `fetch`...) sobre `apps/extension/src`, `packages/*/src` y `tools/`, no de memoria.
`packages/*` no emiten nada por si mismos (sin `console`, sin E/S): solo devuelven datos a la pagina.

## 1. Inventario y veredicto

| Id | Superficie | Contenido | Veredicto | Control | Canario |
|---|---|---|---|---|---|
| S-01 | Resultado de importacion T06 (`<pre>`) | recuentos, comparacion sintetica, origenes externos | OK (6.1) | `toPublicImportSummary` | `diagnostics-public-surfaces` [S-01..S-03]; `diagnostics-privacy-canary` |
| S-02 | Lineas de estado T06: ledger, veredicto, recuento externo, panel de rutas, aviso de descarte | numeros y frases fijas | OK | textos construidos solo con contadores | idem (7 instantaneas del flujo, con ruta tecleada y recuento externo); `diagnostics-public-errors` (aviso) |
| S-03 | Entorno, permisos, APIs, red; detalle de T03/T09/T11 | metadatos tecnicos | **Corregido** (F3, F4, F5) | errores ajenos reducidos a categoria | [S-03] origenes sin ruta/query; T09 sin mensaje ajeno |
| S-04 | Informe JSON en pantalla | contrato `claude-handoff-diagnostics/1` | OK + endurecido | lista permitida de rutas de claves; `publicTests()`; T06 antiguo -> frase fija (D2); T01-T05/T07-T11/P01 antiguos -> frase fija (D5) | [S-04] (informe con y sin fixture sintetico); D2 en `diagnostics-public-errors`; D5 en `diagnostics-legacy-d5` |
| S-05 | Informe copiado al portapapeles | idem | OK | mismo `buildReport()` | [S-05] identico al de pantalla |
| S-06 | Informe descargado (2 botones) | idem; nombre fijo `claude-handoff-diagnostico.json` | OK | idem | [S-06] |
| S-07 | ZIP de prueba (`zipOut` + descarga) | 3 ficheros sinteticos fijos | OK | contenido constante, hash dorado | [S-07] desempaqueta el Blob descargado |
| S-08 | `alert()` | avisos y errores | **Corregido** (F1, F5; decision D3) | `publicErrorText` | [S-08]; `diagnostics-public-errors` |
| S-09 | `console.*` | un `error` y un `warn` | **Corregido** (F2) | solo categoria; el `warn` usa frases fijas | [S-09]; `diagnostics-public-errors` |
| S-10 | Notas libres del usuario | texto libre; se exporta | **Mitigado** (F6; decision D1) | omision aproximada de rutas al exportar + avisos | [S-10] |
| S-11 | `userAgent`, `platform`, `reportedBrowser`, `instanceId`/token, `generatedAt`, `geckoId` | metadatos | Permitido con restricciones (seccion 3) | claves cerradas; solo prefijo de 8 caracteres | [S-11] |
| S-12 | `storage.local` (pagina y background) | estado de pruebas y contadores | OK | lista cerrada de claves; por registro de `results[]` se anade `fmt` (v0.2.7, D5) | [S-12] (+ `background-privacy`) |
| S-13 | Mensajes `runtime.sendMessage` | ping, hash de "abc", origen | OK | protocolo sin datos de usuario | [S-13] |
| S-14 | Script de contenido (corre en la pagina del usuario) | `origin`, `readyState`, version | OK | no lee URL/titulo/DOM | [S-14] con URL, titulo y cuerpo con canarios |
| S-15 | Bundles distribuidos | codigo y manifiestos | OK | sin sourcemaps ni rutas del equipo que compila | `builds-privacy.test.ts` (requiere `build:ext`) |
| S-16 | CLI `npm run env-report` (se pega en informes) | SO, Node, versiones | OK | sin rutas ni usuario | [S-16] con HOME/USERPROFILE/cwd con canario |
| S-17 | CLI `npm run package`; `RELEASE-MANIFEST.json` | nombre y hash del ZIP | **Corregido** (F7) | solo el nombre del ZIP | [S-17] (salida normal y error) |
| S-18 | CLI `gen-fixtures` | mensaje final | **Corregido** (F7) | ruta relativa | [S-18] (copiado a un temporal) |
| S-19 | Repositorio y docs | historico, ficheros de entrega | **Corregido** (F9, D4) | `.bak` eliminado; sin residuos ni rutas de usuario en docs | `tests/repo-hygiene.test.ts` |
| S-20 | Peticiones de red del script de contenido (sonda 0.5, v0.3.0) | 2 GET de lista cerrada a claude.ai, solo bajo peticion | Permitido con restricciones | `probe-guard`; 1 punto de `fetch`; sin red al cargar | `probe-guard.test.ts`, `content-probe.test.ts`, A5 (`builds.test.ts`); M20, M21, M23, M24 |
| S-21 | Resultado de la sonda en pantalla e informe (`probe`) | recuentos y nombres de listas cerradas | Permitido con restricciones | `sanitizeProbeOutcome` en la frontera; `null` si no se ejecuta | `probe-public.test.ts`, `diagnostics-probe.test.ts`; M22, M26 |
| S-22 | Forma del informe de la sonda | numeros, claves/tipos/herramientas de listas cerradas | Permitido con restricciones | `bucket`/`other`; sin valores libres | `probe-shape.test.ts`; M19, M25 |
| S-23 | `storage.local` y la sonda | nada | **Sin superficie** (no se persiste) | sin clave nueva | `diagnostics-probe.test.ts`; M27 |

Fuera de nuestro control: el selector nativo de carpeta del navegador muestra el nombre de la carpeta elegida, y el navegador
puede registrar la actividad de la pagina en sus propias herramientas.

## 2. Hallazgos

| Id | Gravedad | Hallazgo | Estado |
|---|---|---|---|
| F1 | Media-baja | `alert(String(e))` mostraba el mensaje crudo de cualquier error (sumidero sin control; p. ej. un `SyntaxError` de V8 incluye un trozo del texto). Hoy el flujo normal no lo provoca (los `JSON.parse` fallidos se capturan), pero el sumidero estaba abierto | Corregido; **decision D3** |
| F2 | Media-baja | `console.error('...', e)` volcaba el objeto `Error` (mensaje y pila, con el origen interno de la extension) | Corregido: solo la categoria |
| F3 | Baja | El detalle de T09 (que se exporta) incluia `String(e).slice(0, 60/80)` de errores del navegador: mensajes parciales, contra la regla 2.5 | Corregido: categoria |
| F4 | Baja | El detalle de T03 volcaba `JSON.stringify(respuesta)` del background | Corregido: frase fija |
| F5 | Baja | Mensajes de error de permisos en pantalla/alert con `String(e)` | Corregido |
| F6 | Media | Las notas son texto libre y se exportan en `tests[].note`; el usuario puede pegar una ruta | Mitigado (D1); no eliminable |
| F7 | Baja | `package-release` imprimia la ruta absoluta del ZIP y `gen-fixtures` la raiz del repo (incluyen el directorio de usuario) | Corregido |
| F8 | Baja | Un registro T06 *legacy* restaurado de `storage` se exportaba tal cual (`detail` y `note`), sin pasar por las frases fijas (decision de 4B) | **Corregido (D2, v0.2.6)**: `detail` -> frase fija con el estado; la nota sigue la politica D1 |
| F10 | Baja | Los registros restaurados de T01-T05, T07-T11 y P01 con formato previo a 6.2 conservaban su `detail` (p. ej. T09 con un mensaje de error truncado) y solo pasaban por el redactor de rutas | **Corregido (D5, v0.2.7)**: `detail` -> frase fija con el estado; pantalla y `storage` intactos |
| F9 | Info | `docs/phase-0/R-RUTAS-PROGRESS.md.bak` viajaba en el ZIP; `R-RUTAS-PROGRESS.md` cita `C:\ch\revision\rev2-trabajo\...` (sin usuario) | **Corregido (D4, v0.2.6)**: `.bak` borrado; la ruta historica no contiene usuario y se conserva como registro |

## 3. Decisiones (D1-D4 cerradas el 8 dic 2026 y aplicadas en v0.2.6; D5 aprobada el 8 dic 2026 y aplicada en v0.2.7)

| Id | Decision | Aplicacion |
|---|---|---|
| D1 | Mantener la omision aproximada de rutas (`[ruta omitida]`) solo al exportar/copiar; `storage` y el campo de la nota no se alteran; avisos en `notes[]` | `publicTests()` + `redactPathLikeText`; canario [S-10] y prueba "DOCUMENTADO (D1)" de `storage`. *Limites que se mantienen*: no detecta URLs con id de chat, nombres propios ni contenido |
| D2 | Al exportar, el `detail` de un T06 antiguo restaurado de `storage` se sustituye por una frase fija con el estado | `legacyT06Detail()` en `public-output.ts`; canarios en `diagnostics-public-errors` y `diagnostics-report-compat`; mutacion M15. La pantalla (tarjeta T06) sigue mostrando el detalle local restaurado: D2 se acoto a la **exportacion** |
| D3 | El `alert` muestra `Error (categoria: ...)`, sin mensaje ni pila | asercion de 4B.1 A.4 actualizada en `diagnostics-verdicts-page.test.ts`; canario [S-08] |
| D4 | Borrar `R-RUTAS-PROGRESS.md.bak` y revisar residuos y fugas en scripts/entregas | `.bak` borrado; `tests/repo-hygiene.test.ts` (sin residuos ni rutas de usuario en docs); CLI cubiertos por [S-16..S-18]; manifiesto verificado contra el ZIP (ver CHANGELOG 0.2.6) |
| D5 | Extender D2 a T01-T05, T07-T11 y P01 restaurados con formato previo a 6.2: frase fija con el estado al exportar/copiar; sin alterar pantalla ni `storage` | marca `fmt: "6.2"` + `legacyD5Detail()`; `diagnostics-legacy-d5`; mutaciones M16-M18 (v0.2.7) |

### D5 (aprobada el 8 dic 2026; aplicada en v0.2.7)
Los registros restaurados de `storage` de T01-T05, T07-T11 y P01 con formato previo a 6.2 ya no se exportan con su `detail` original: se sustituyen por
`Registro <id> anterior (formato previo a 6.2): detalle original no exportado por privacidad; estado=<estado>` (estado de una lista cerrada; otro valor -> `not_run`).
- **Como se distingue "antiguo":** los registros que escribe v0.2.7 llevan en `storage` la clave `fmt: "6.2"` (`STORAGE_FORMAT`). Sin esa clave, o con otro valor, el registro es antiguo. T06 conserva su propio camino (D2, indicador `legacy`).
- **Alcance:** solo la **exportacion** (informe en pantalla, portapapeles, descarga). La tarjeta en pantalla y `storage` conservan el detalle local; un registro antiguo no recibe `fmt` al reescribirse (p. ej. al editar otra nota) y sigue siendo antiguo.
- **Deja de ser antiguo** al repetir la prueba (`setResult` nuevo escribe detail nuevo y marca `fmt`). Un veredicto manual sobre un registro antiguo cambia el estado pero **no** lo rehabilita (el detail local sigue incluyendo el texto antiguo).
- **Un `detail` vacio** se exporta vacio (nada que ocultar; evita 11 frases de `not_run` en perfiles antiguos).
- **Redaccion de rutas (D1)** sigue aplicando a la nota y a la frase; el contrato del informe (claves de `tests[]`, `notes[]`) no cambia; `fmt` no sale en el informe.
- **Cambio de `storage` (S-12):** clave nueva `fmt` por registro (lista de claves permitidas actualizada en [S-12]).
- Implementacion: `STORAGE_FORMAT`, `D5_IDS`, `isLegacyD5Record`, `legacyD5Detail` en `public-output.ts`; `legacyIds`, `persist()`, `setResult(..., {keepLegacy})` y `publicTests()` en `main.ts`. Canarios: `diagnostics-legacy-d5.test.ts` (16) y 4 unitarias en `public-output.test.ts`. Mutaciones M16 (exporta crudo), M17 (no guarda `fmt`), M18 (veredicto manual rehabilita).
- **Limite:** un `storage` editado a mano con `fmt: "6.2"` evita la frase fija (solo el redactor de rutas aplica); quien manipula el perfil ya controla los datos (A11).

### Politica de metadatos (S-11)
- `userAgent`/`platform`: se exportan **por diseno** (evidencia de compatibilidad, P5); entropia baja pero no nula. Solo `navigator.userAgent`
  y `platform`; cualquier campo nuevo de `environment` rompe el canario.
- `instanceId` (aleatorio, efimero, regenerado en cada arranque del background) y el token de T04: el informe lleva solo los 8 primeros
  caracteres; el valor completo vive unicamente en `storage` local. Ningun UUID completo puede aparecer en una exportacion.
- `generatedAt`: marca de tiempo; `geckoId`: constante del manifiesto.

## 4. Observaciones (sin cambio de codigo)
- O1. El runtime de WXT en el script de contenido lee `location.href` **localmente** (vigilante de navegacion); no lo envia. Por eso la
  comprobacion estatica de bundles no lo prohibe y la garantia de comportamiento es el canario S-14.
- O2. El background guarda `msg.origin` sin validarlo; solo contextos de la extension pueden enviarle mensajes, asi que no es alcanzable desde una web.
- O3. En `renderPermissions`, el banner de error de `permissions.getAll` se anade y se borra en la misma llamada (`replaceChildren`): defecto cosmetico previo.
- O4. `externalResourceOrigins` se apoya en que `location.origin` coincida con el origen de los recursos propios; si no coincidiera en algun motor,
  podria aparecer el origen de la extension (UUID en Firefox). Probado solo en jsdom.

## 5. Como verificar por mutacion
`node tools/mutation-6-2.mjs` reintroduce 18 fugas (una o mas por superficie), ejecuta las pruebas pertinentes, exige que fallen y restaura
el fichero (`--only M3`, `--restore` si se interrumpe). Resultado: **14/14 en tu Windows (v0.2.5); 15/15 en tu Windows (v0.2.6); 18/18 en Linux (v0.2.7, D5)**. Falta la mutacion de S-15 (sourcemaps):
poner `vite: () => ({ build: { sourcemap: true } })` en `wxt.config.ts`, `npm run check:ext` y comprobar que `builds-privacy` falla.

## 6. Limites de esta evidencia
Jsdom y un `chrome` simulado: demuestran la logica de las salidas, **no** el comportamiento real de Chrome/Firefox (descargas, portapapeles,
mensajes de error reales). Pendiente: validacion manual en Windows (importar una carpeta con id no sintetico, revisar JSON copiado y consola).
