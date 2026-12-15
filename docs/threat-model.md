# Modelo de amenazas (TAREA 6.3, v0.2.7 - APROBADO y vigente)

Estado: **aprobado por el usuario el 8 dic 2026** como modelo de amenazas del alcance actual (esqueleto 0.4: diagnostico e importacion manual local y sus salidas S-01..S-19, decisiones D1-D5 y puntos 8-9 de `privacy.md`). Se revisa al cambiar el alcance (ver "Regla de cambio"). No adelanta `packages/handoff` ni `packages/export`.

Alcance acotado a la **extension actual** (esqueleto 0.4: diagnostico, permisos e importacion manual local de carpetas) y a su entrega.
**Fuera de alcance, sin adelantar:** `packages/handoff`, `packages/export`, el conector nativo y el escaneo/redaccion de secretos (fases 5-6); aqui
solo se listan como amenazas futuras. Base: `auditoria-salidas-publicas-6.2.md` (inventario S-01..S-19, hallazgos F1-F10, decisiones D1-D5 cerradas)
y `privacy.md` puntos 6, 8 y 9. Decisiones D1-D5 cerradas.

Evidencia: toda la verificacion es **automatica, en jsdom con un `chrome` simulado** (Linux; v0.2.5 tambien en tu Windows) mas comprobaciones
manuales puntuales de la UI. No demuestra el comportamiento real de Chrome ni Firefox (descargas, portapapeles, errores reales del navegador).

## Activos
1. Contenido, nombres y rutas de las carpetas que el usuario selecciona; identificadores de sesion.
2. Notas de texto libre del usuario.
3. Metadatos del navegador y del equipo (`userAgent`, `platform`, `instanceId`, token de T04).
4. La pagina de claude.ai (URL, titulo, conversaciones), donde corre el script de contenido.
5. La propia entrega (ZIP, builds, docs, manifiesto): lo que ve quien la recibe.

## Limites de confianza
1. Carpeta seleccionada -> memoria de la pagina de diagnostico (solo lo elegido; ficheros sensibles solo por nombre, sin leer).
2. Pagina de diagnostico -> **salidas publicas** (S-01..S-09): lo que el usuario copia, descarga, captura o pega fuera.
3. Pagina de claude.ai -> script de contenido -> background (S-13, S-14): solo `origin`, `readyState` y version. **Desde v0.3.0 (tarea 0.5):** ademas, bajo peticion explicita, la sonda (S-20..S-22): el script de contenido lee la respuesta de claude.ai SOLO en memoria y devuelve un informe de forma (numeros y nombres de listas cerradas).
4. Persistencia local `storage.local` (S-12): no sale del perfil del navegador, pero sobrevive entre versiones.
5. Repositorio/ZIP -> terceros (S-15..S-19).

## Politica de salidas publicas (resumen normativo; detalle en la auditoria)
- **Solo recuentos** de la importacion; `sessionIds` reales nunca salen (`importSummary.sessionIds` vacio salvo el fixture sintetico). El recuento externo de T06 vive solo en memoria. (`privacy.md` punto 8.)
- **Errores**: categoria de lista cerrada; nunca mensaje ni pila (`alert`, `console`, informe). (D3)
- **Texto libre**: omision aproximada de rutas solo en la copia exportada; `storage` guarda lo escrito. No es una garantia. (D1)
- **Registros antiguos**: el `detail` de un T06 restaurado de formato previo a 4B (D2) y el de T01-T05, T07-T11 y P01 restaurados sin la marca de formato `fmt: "6.2"` (D5) se exportan como frase fija con el estado (lista cerrada). La pantalla y `storage` no se alteran.
- **Metadatos**: `userAgent`/`platform` por diseno; `instanceId`/token solo con prefijo de 8 caracteres; lista cerrada de claves del informe.
- **Entrega**: CLI sin rutas absolutas; sin sourcemaps ni rutas del equipo que compila en los bundles; sin ficheros residuales. (D4)

## Amenazas (alcance actual)
| Id | Amenaza | Superficies | Mitigacion | Canario | Riesgo residual |
|---|---|---|---|---|---|
| A1 | Fuga de ids, rutas, nombres o contenido de la importacion en informes o capturas | S-01..S-06 | solo recuentos; `toPublicImportSummary`; lista cerrada de claves | `diagnostics-public-surfaces` (S-01..S-06), `diagnostics-privacy-canary` | Solo probado en jsdom |
| A2 | Mensajes de error con fragmentos de contenido o rutas | S-03, S-08, S-09 | categoria cerrada; frases fijas | S-08, S-09 y `diagnostics-public-errors` (errores hostiles) | Menos detalle para depurar (D3) |
| A3 | Rutas o datos personales en notas | S-10 | avisos + omision aproximada al exportar | S-10 | No detecta URLs con id de chat, nombres ni contenido; `storage` conserva la nota (D1) |
| A4 | Detalles antiguos en `storage` exportados sin controles | S-04..S-06 | T06 antiguo -> frase fija (D2); T01-T05/T07-T11/P01 sin marca `fmt` 6.2 -> frase fija (D5); redactor de rutas en todo `detail` | D2 en `diagnostics-public-errors` y `report-compat`; D5 en `diagnostics-legacy-d5`; mutaciones M15-M18 | La tarjeta en pantalla y `storage` conservan el detalle local antiguo hasta repetir la prueba; un registro nuevo se guarda con `fmt` y se exporta normal; un `storage` manipulado a mano con `fmt: "6.2"` evita la frase fija (el redactor de rutas sigue aplicando; ver A11) |
| A5 | Huella del equipo en el informe | S-11 | claves cerradas; prefijo de 8 caracteres | S-11 | `userAgent`/`platform` se exportan por diseno |
| A6 | El script de contenido lee o envia datos de la conversacion | S-13, S-14 | no lee DOM/URL/titulo; mensaje de 3 campos | S-14, `builds-privacy` | El control de bundle es estatico; el runtime de WXT lee `location.href` en local |
| A7 | Salida de red desde la pagina o el background | S-03 | CSP `connect-src 'none'`; sonda `data:`; sin permisos nuevos | A3/A5 de `builds.test`, T11 | T10 es manual; el script de contenido no esta cubierto por la CSP |
| A8 | Lectura de ficheros no autorizados | S-01 | solo lo seleccionado; sensibles omitidos por nombre | tests de cowork | El selector nativo del navegador esta fuera de nuestro control |
| A9 | Fuga por la propia entrega (rutas de quien compila, residuos, CLI) | S-15..S-19 | sin sourcemaps; CLI con nombres relativos; higiene | `builds-privacy`, `tools-output-privacy`, `repo-hygiene` | El historico conserva `C:\ch\...` (sin usuario) |
| A10 | Cambios del formato privado de Claude | - | adaptadores aislados, `raw` conservado, avisos | parsers | - |
| A11 | Manipulacion de `storage` por otra extension o por el usuario | S-12 | restauracion validada; registros invalidos se descartan; marca `fmt` solo exacta `"6.2"` | restore tests; D5 (`fmt` ajeno -> antiguo) | Un usuario con acceso al perfil ya controla los datos |

## Tarea 0.5: sonda de claude.ai (S-20..S-23; ADR-0012)
| ID | Amenaza | Control | Prueba |
|---|---|---|---|
| A9 | La sonda contacta con otro origen, usa otro metodo o mas de 2 peticiones | guardia de lista cerrada (`probe-guard`), un unico punto de `fetch` | `probe-guard.test.ts`, A5 en `builds.test.ts`; mutaciones M20, M21, M24 |
| A10 | El informe de la sonda incluye contenido del chat (titulo, texto, UUID, claves o nombres dinamicos, mensajes de error) | solo numeros y nombres de listas cerradas; errores solo por categoria | `probe-shape/run/public.test.ts`, `content-probe.test.ts`; M19, M23, M25 |
| A11 | La pagina acepta un resultado ajeno (otro contexto) tal cual | `sanitizeProbeOutcome` reconstruye desde listas cerradas | `probe-public.test.ts`, `diagnostics-probe.test.ts`; M22, M26 |
| A12 | El resultado de la sonda se persiste | solo en memoria de la pagina; no hay clave nueva en `storage` (S-23: **sin superficie**, vigilada) | `diagnostics-probe.test.ts`; M27 |

Nota v0.3.1 (0.5-bis): S-22 incluye ahora tipos de valor de claves fuera de lista (lista cerrada de 6), motivos de `partial` (lista cerrada de 7), `raices` y el desglose de la ruta (solo numeros); canarios y M30/M32. Sin superficie nueva de red ni de `storage`.

Inventario: S-20 (peticiones del script de contenido), S-21 (resultado de la sonda en pantalla/informe: clave `probe`, `null` si no se ejecuto), S-22 (forma del informe), S-23 (`storage`: no se usa). Limite de A9: el script de contenido
**no** esta cubierto por la CSP de la extension; el control es estatico y por observacion manual (0.5-M2), no una garantia. `location.pathname` se lee una vez, solo para el UUID del chat (en memoria).

## Amenazas futuras (no cubiertas; no se adelantan)
Secretos en transcripts y archivos exportados (escaneo obligatorio, fase 5); contenido exportado malicioso HTML/SVG/JS (se tratara como texto, sin renderizar);
rutas hostiles y enlaces simbolicos en el conector nativo (validacion de rutas reales, fase 6); paquete de continuidad (`handoff`/`export`).

## Regla de cambio
Cualquier campo nuevo del informe, clave nueva de `storage`, mensaje nuevo del protocolo o salida nueva (`console`, `alert`, descarga, CLI) debe (1) entrar en el
inventario de la auditoria, (2) tener canario y (3) verificarse por mutacion (`tools/mutation-6-2.mjs`).

## Pendiente (fuera del cierre de 6.3)
Validacion de v0.2.7 en Windows (Chrome y Firefox); T06 con ruta larga real (sigue abierto, ajeno a 6.3); hito 0-B sin aprobar.

## Adenda v0.3.2 (Fase 2 basica)
- **S-23 (exportador)**: el contenido exportado es el producto y puede contener datos del usuario; se redactan secretos por defecto en la copia (`packages/secrets`), que no es exhaustivo (la revision humana sigue siendo obligatoria). Mitigaciones probadas: el manifiesto no lleva titulos, ids, nombres ni texto (canario; M35); redaccion activa por defecto (M34); los mensajes fuera de la rama activa no se pierden (M36); el Markdown no se rompe con vallas de codigo en el contenido (M37); `hashes.sha256` permite detectar alteraciones. El exportador no esta conectado a la extension: no hay superficie nueva de red, permisos ni `storage`.
- **S-24 (medicion 0.6)**: `tools/measure-sessions.mjs` solo imprime numeros (M40) y no sigue enlaces simbolicos.

## Adenda v0.3.3 (exportacion local conectada a la UI)
- **S-25 (ZIP exportado)**: contiene contenido de las sesiones por diseno. Mitigaciones: solo se genera al pulsar el boton; redaccion de secretos por defecto en la copia (casilla visible; `redact:false` queda declarado en manifiesto e `INDICE.json`); nombres de carpeta `sesion-NN` (sin ids ni rutas); `hashes.sha256` detecta alterados, ausentes y no listados; nada en `storage` ni en el informe; sin red ni permisos nuevos. **Riesgo residual**: la redaccion no es exhaustiva y el usuario puede compartir el ZIP sin revisarlo.
- **S-26 (`CONTINUAR.md` y prompt)**: solo numeros, estados, codigos y marcas de tiempo con formato ISO validado; ninguna cadena de la fuente (contenido, titulo, modelo, nombre de herramienta, metodo de evidencia) se copia. Defensa en profundidad: `findUnsafeCategories` aborta con `HandoffError('unsafe_output')` ante UUID, rutas Windows/UNC/POSIX o secretos. Probado con canarios.
- **S-27 (panel de la pagina)**: la pantalla muestra solo el resumen publico (`LocalExportSummary`); los errores se publican por categoria cerrada (`publicErrorLabel`), nunca con mensaje. El portapapeles recibe solo el prompt (sin contenido).
- Sin cambios: permisos, CSP, ausencia de `webRequest`/`nativeMessaging`/`downloads`. No hay mutaciones nuevas en `tools/mutation-6-2.mjs` (40 siguen siendo las de v0.3.2).
