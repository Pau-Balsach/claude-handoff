# Registro de cambios

Formato: [version] - fecha - hito. Las entregas anteriores NO se sustituyen: cada version tiene su ZIP.

## Sin version - chequeo completo (fase A3)
- Sin el polyfill de precarga de Vite en la compilacion (no hay `fetch` de runtime en fragmentos compartidos). Las URLs de patron de pestana del popup estan en la lista de literales permitidos de la prueba de compilacion (no son peticiones; las peticiones siguen limitadas por probe-guard). Avisos de `npm audit` en herramientas de desarrollo documentados.

## Sin version - datos de contacto de la fase A2
- Correo y usuario de GitHub rellenados en la politica de privacidad, SECURITY.md, README y PUBLICAR.md; fecha de la politica 15/12/2026.

## Sin version - nombre e identificador definitivos
- Nombre "Claude Handoff". Identificador de Firefox sin dominio: `claude-handoff-<uuid>@extension` (antes `claude-handoff-export@handoff-ext.example`). No cambiar tras publicar.

## Sin version - preparado para publicar
- Icono (16/32/48/96/128 PNG en `apps/extension/public/icon/`, SVG maestro en `docs/store/assets/`) y `default_icon` de la barra. README publico (el antiguo pasa a `docs/HISTORIAL_DE_VERSIONES.md`), `SECURITY.md`, plantilla de issues, CI de GitHub, `docs/REVISION_AMO.md` y guia `docs/PUBLICAR.md`. Scripts `npm run zip:firefox` / `zip:chrome` (ZIP de extension + ZIP de fuentes reproducible). El popup ya no usa `innerHTML` (el validador de Firefox queda con 0 avisos). LICENSE MIT definitiva.

## Sin version - LEEME mas claro sobre que adjuntar
- El LEEME aclara que con `PAQUETE_UNICO.md` basta si el trabajo no depende de tus archivos y que, si depende, se puede subir toda la carpeta de entrega salvo el LEEME; y que, si el chat no ve algun adjunto, se deja solo el paquete unico y se pega su texto.

## Sin version - reanudar con cuidado
- El LEEME ya no dice "continua donde se quedo" (hacia que el chat nuevo actuara antes de comprobar nada): pide resumir, comprobar el estado actual y esperar confirmacion. El prompt y `ACCION_INTERRUMPIDA.md` avisan de que la ultima accion pudo ejecutarse ya, entera o a medias, y de que hay que mirar el estado actual antes de repetir acciones con efectos fuera del chat (editar o borrar documentos, enviar mensajes).

## Sin version - texto pegado
- Los adjuntos sin nombre (texto pegado en el chat) se muestran como "texto pegado (sin nombre)" en CONTINUAR.md y el LEEME, y se copian a la entrega como `ADJUNTOS_TEXTO/texto-pegado-NNN.txt`.

## Sin version - ZIP en dos carpetas
- El ZIP de chat y de proyecto se organiza en `1_ENTREGA_NUEVA_CUENTA/` (lo que se lleva a la cuenta nueva, con `LEEME_PRIMERO.txt`) y `2_ARCHIVO_COMPLETO/` (paquete integro, hashes verificables dentro). La entrega incluye `PAQUETE_UNICO.md`, `ACCION_INTERRUMPIDA.md` si hubo corte, `ARCHIVOS_ACTUALES/`, `ADJUNTOS_TEXTO/` y `ADJUNTOS_ORIGINALES/`. Los originales binarios se mueven (no se duplican). Ver `docs/estructura-zip.md`.

## Sin version - popup
- Al pulsar el icono se abre un popup moderno (claro/oscuro) con: Extraer chat, Extraer proyecto, Ejecutar tests automaticos (abre `diagnostics.html#auto`) y Menu y configuracion (abre o enfoca `diagnostics.html`), mas el interruptor "Enmascarar secretos" (`popupRedact`). Deteccion de la pestana activa; botones deshabilitados si no hay chat/proyecto; mensajes de error comprensibles. Sin permisos nuevos.

## Sin version - nombre e identificador para publicar
- Nombre del manifiesto: "Claude Handoff"; descripcion corta de tienda; ID de Firefox `claude-handoff-export@handoff-ext.example` (antes `claude-handoff@localhost`). No cambiarlo tras publicar.

## Sin version - textos para publicar
- `docs/store/`: politica de privacidad (ES y EN), ficha de tienda, justificacion de permisos, declaracion de uso de datos y notas para el revisor. `docs/privacy.md` y `docs/permisos.md` actualizados (CONTINUAR.md ya lleva contenido; exportar proyecto no anade permisos).

## Sin version - el historial compacto conserva el codigo
- El recorte del historial de `PAQUETE_UNICO.md` acorta la prosa pero conserva enteros los bloques de codigo (hasta el doble del limite por bloque). Antes un codigo mostrado en una respuesta larga (p. ej. un `Main.java` de un chat cortado) podia perderse.

## Sin version - ACCION_INTERRUMPIDA.md
- Con indicios de interrupcion, el paquete incluye `ACCION_INTERRUMPIDA.md` (y la seccion E de `PAQUETE_UNICO.md`): para cada herramienta de la ultima respuesta de Claude, la peticion COMPLETA (comando bash/PowerShell, codigo de create_file, etc.) y su resultado. `powershell`, `pwsh`, `shell`, `cmd` y `terminal` cuentan como shell en la lista de comandos.

## Sin version - deteccion de chat cortado
- Nuevo indicio INFERIDO en la seccion 3 de `CONTINUAR.md`: la ultima respuesta de Claude usa herramientas y termina sin texto final (tarea cortada por limite de contexto o de uso justo tras ejecutar acciones). Comprobado con un chat real que se quedo sin tokens.

## Sin version - chat mas reciente del proyecto
- `chats/INDICE_CHATS.md` muestra la fecha de actualizacion de cada chat y marca el MAS RECIENTE, para continuar desde el estado mas actual.

## Sin version - PAQUETE_UNICO compacto
- `PAQUETE_UNICO.md` usa un historial COMPACTO (texto de usuario y de Claude, una linea por herramienta, sin razonamiento ni salidas; presupuesto de 100 KB con recorte adaptativo) y recorta cada archivo a 20000 caracteres. Con chats reales pasa de 300-537 KB a unos 120 KB. El historial completo sigue en `HISTORIAL_COMPLETO.md`.

## Sin version - proyecto con todos sus chats
- "Exportar proyecto abierto de claude.ai" incluye ahora cada chat de la primera pagina de la lista (maximo 25) con su paquete habitual (`chats/NN-titulo/`, con `PAQUETE_UNICO.md`, versiones y originales) y `chats/INDICE_CHATS.md`. Los chats que no se puedan leer quedan declarados.

## Sin version - exportar proyecto
- Nuevo boton "Exportar proyecto abierto de claude.ai": lee (solo GET, lista cerrada) detalle, docs, docs compactos, ficheros y chats del proyecto y genera `claude-handoff-proyecto.zip` con `PROYECTO.md`, `ESTRUCTURA.txt` (solo nombres de campos) y los JSON originales. Rutas tomadas de las que usa la propia pagina. `ProbeBudget` admite limite explicito (por defecto sigue siendo 2).

## Sin version - estado de adjuntos en CONTINUAR.md
- La lista de adjuntos de `CONTINUAR.md` indica por adjunto si tiene original en `originales/`, texto extraido, o ninguno de los dos.

## Sin version - aviso de chat de continuacion
- `CONTINUAR.md` avisa cuando el primer mensaje parece un prompt de continuacion con un paquete adjunto (se exporto el chat equivocado).

## Sin version - PAQUETE_UNICO.md
- Nuevo fichero `PAQUETE_UNICO.md` (prompt + CONTINUAR.md + historial + version actual de cada archivo reconstruido) para cuando el chat nuevo no recibe el contenido de varios adjuntos. El prompt y CONTINUAR.md piden adjuntar tambien las versiones actuales de `files/versions/`.

## Sin version - CONTINUAR.md con contenido
- Nueva seccion 2b de `CONTINUAR.md` (opcion `includeContent`, activada en las exportaciones de la extension): primer mensaje del usuario, ultimos 3, ultima respuesta de Claude, archivos reconstruidos con su version actual y ultimos 20 comandos de shell, copiados literalmente y con secretos redactados. Sin la opcion el documento sigue siendo solo recuentos.

## Sin version - exportacion: Claude Docs
- El motor de archivos reconstruye los documentos de Claude Docs (`batch` con `container.create.doc.markdown` y ampliaciones `update` al final) como `claude-docs/<titulo>.md`. Comprobado con un chat real; otras operaciones de Docs quedan solo en el historial con aviso.

## Sin version - sonda: herramientas y artefactos
- La sonda reconoce ahora las herramientas del chat reales (`Artifact`, `tool_search`, `show_widget`, `read_me`, `image_search`, etc.) en vez de contarlas como `other`. Las `mcp__*` y `servidor:herramienta` se agrupan como `mcp_tool` sin nombrarlas.
- La herramienta `Artifact` (publicacion) se cuenta en `herramienta_artifacts` y sus acciones (`publish`, `edit`, `read`...) salen en `comandos`.
- Sin cambios de privacidad: sigue sin publicarse ningun nombre fuera de listas cerradas.

## [0.3.11] - 2026-12-10 - Fase 3: descarga de originales de adjuntos (ADR-0014) - CANDIDATA

- Exportacion de chat: por cada adjunto con `original_asset` se descarga el original con un GET a `/api/organizations/<org>/files/<file>/content` (nueva forma en la lista cerrada). Maximo 32 descargas, 8 MiB por fichero y 24 MiB por exportacion. Se copian a `originales/` con `INDICE.json` (SHA-256; sin ids ni rutas). Los binarios NO se escanean en busca de secretos.
- Fallos declarados por categoria cerrada en el resumen.
- Sin cambios de permisos, CSP ni de la sonda (que no descarga nada). Versiones 0.3.11.
- Pruebas nuevas en `probe-files.test.ts`. Un texto de resumen antiguo se actualizo en `web-export.test.ts`.
- Pendiente: prueba manual M1 con un chat real (comparar el SHA-256 del original descargado con el fichero original).

## [0.3.10] - 2026-12-10 - Fase 3: claves de primer nivel de objetos fuera de lista (ADR-0013 ampliado) - CANDIDATA

- La sonda publica los nombres y tipos de las claves de primer nivel de los objetos fuera de lista de las referencias de archivo, como `padre.hijo` (p. ej. `original_asset.url:string`). Mismo filtro por segmento, maximo 12; el resto se cuenta. Nunca valores.
- Pruebas nuevas del sanitizador de anidados. Versiones de paquete 0.3.10.

## [0.3.9] - 2026-12-10 - Fase 3: tipo de valor de los nombres publicados (ADR-0013) - CANDIDATA

- La sonda publica, para cada nombre de clave fuera de lista de las referencias de archivo, su **tipo de valor** (lista cerrada: `string`, `object`, `array`, `null`, `number`, `boolean`). Nunca el valor. Sanitizador `sanitizeKeyTypes` con pruebas.
- Texto de pantalla: `nombre:tipo`.
- Sin cambios de permisos, CSP ni endpoints. Versiones de paquete 0.3.9.

## [0.3.8] - 2026-12-10 - Fase 3: nombres de claves fuera de lista en la sonda (ADR-0013) - CANDIDATA

- Enmienda parcial de ADR-0012 (ADR-0013, aceptada por el usuario): el informe de la sonda publica los **nombres** de las claves de referencias de archivo que no estan en la lista cerrada, solo si cumplen `^[a-z][a-z0-9_]{0,39}$` (maximo 12). El resto se cuenta en `otherFileRefKeyNamesDropped`.
- Nunca se publican valores, nombres de fichero ni contenido. Nuevas pruebas de `splitKeyNames`.
- Permisos, CSP y lista cerrada de endpoints sin cambios. Versiones de paquete 0.3.8.

## [0.3.7] - 2026-12-10 - Fase 3: indice de versiones sin rutas - CANDIDATA

- `packages/handoff`: `files/INDICE_ARCHIVOS.json` guarda en `file` solo el nombre del fichero; antes guardaba la ruta absoluta del origen (p. ej. `/mnt/user-data/outputs/...`). `exportedAs` no cambia (localiza el fichero dentro del paquete).
- Prueba nueva en `handoff.test.ts`: el indice no contiene barras ni unidades de disco en `file`, ni rutas de equipo.
- Sin cambios de permisos, CSP ni de la extension. Versiones de paquete 0.3.7.
- Pendiente (no tocado): el contenido de un HTML editado puede contener errores de la edicion (p. ej. `</body>` duplicado); el exportador reproduce el contenido tal cual.

## [0.3.6] - 2026-12-10 - Fase 3: originales de sesion (uploads/outputs, incluidos binarios) en el ZIP - CANDIDATA

- `apps/extension/src/lib/export-panel.ts`: con `originals` (los ficheros importados) cada sesion copia sus `uploads/` y `outputs/` a `originales/sesion-NN/` (fuera de `sesion-NN/`, para no alterar `hashes.sha256` del paquete). Binarios byte a byte; textos redactados solo en la COPIA (`redact` activado por defecto); nombres con prefijo secuencial por area (nunca se pisan, ni con el mismo nombre en subcarpetas distintas). `INDICE.json` (estado, `sha256` de la copia y `originalSha256` del fichero importado) y `SHA256SUMS` por sesion.
- Honestidad: los binarios NO se escanean en busca de secretos y se declaran (`binary_not_scanned`); lo que no tiene contenido (`no_content`) o no cabe en `MAX_ORIGINALS_TOTAL_BYTES` (128 MiB por ZIP, `omitted_by_limit`) queda listado y mantiene el codigo `session_files_not_exported`. Si todo se copio, el codigo ya no se declara.
- Resumen publico: nuevo bloque `originals` solo con numeros. `INDICE.json` global: mismo bloque.
- `diagnostics/main.ts`: conserva en memoria los ficheros importados para la exportacion (se limpia al importar de nuevo). Nada en `storage`.
- Dependencia de workspace `@claude-handoff/secrets` en la extension (sin paquetes externos nuevos). Permisos y CSP sin cambios.
- Pruebas nuevas (8) en `export-panel.test.ts`. **No ejecutadas todavia** y solo con fixtures sinteticos; sin probar en navegador real.
- Correcciones de esta entrega: el script de contenido centraliza la lectura de la ruta (`chatContext`) y la llamada de red (`fetchFn`) en un unico punto, compartido por `probe-run` y `chat-export` (antes habia dos, y `builds`/`builds-privacy` fallaban; el fallo tambien existe en v0.3.5). Texto del resumen de originales sin nombres de carpeta (`export-panel.test.ts`).
- Pendiente Fase 3: originales de claude.ai (descarga de adjuntos; requeriria peticiones nuevas, decision aparte) y proyectos.

## [0.3.5] - 2026-12-10 - Fase 3: herramienta `Artifact` (publish/edit) - CANDIDATA

- `file-engine`: `Artifact` `publish` enlaza la URL con el fichero; cada `edit` (`edits[old_str,new_str]`) genera una version sobre el contenido acumulado. Sin origen conocido: version `content_unknown` y aviso.
- Codificacion: revisada la ruta lectura -> ZIP (UTF-8 en todos los pasos); no se ha reproducido doble codificacion y no se transforma el contenido. Prueba de regresion con acentos.
- Probado solo con fixtures sinteticos.

## [0.3.4] - 2026-12-10 - Fase 3: artefactos de claude.ai como versiones - CANDIDATA

- `file-engine`: las llamadas a la herramienta `artifacts` (create/update/rewrite) se reconstruyen como versiones en `files/versions/` (ruta logica `/claude-artifacts/<id>.<ext>`). Un comando no reconocido genera aviso y queda en el historial.
- Limites: `MAX_EXTRA_FILES` 64 -> 2048 y versiones exportadas 56 -> 1000. Corrige ademas que las copias en `final/` pudieran superar el limite y abortar el paquete.
- Sin permisos ni peticiones de red nuevas.
- No probado en navegador real; la forma de entrada de `artifacts` es la supuesta (fixtures sinteticos), sin verificar con un chat real.
- Pendiente Fase 3: originales binarios y proyectos.

## [0.3.3] - 2026-12-09 - Cierre de 0.5 en Firefox estable 162.0; Fase 2 basica conectada a la UI (export + handoff + panel local) - CANDIDATA

Candidata pendiente de tu revision. Base: v0.3.2 (SHA-256 `0750a6655c8cba4930de47cee269cc72c47735cc1ea3b60d210f458e401a037b`, 184 ficheros, verificada por ti en Windows PowerShell 5.1: `check:all` y mutaciones 40/40). **Permisos y CSP identicos a v0.3.2** (`storage`, `https://claude.ai/*`, `connect-src 'none'`; sin `webRequest`, `nativeMessaging` ni `downloads`; comprobado por `test:ext` y `lint:ext`). Las entregas v0.3.0, v0.3.1 y v0.3.2 no se tocan.

### Registrado (informado por ti, M atribuido; sin mas detalle)
- **Firefox estable 162.0 (64-bit)**: 0.5-M6 / P4 cubierto; informe de la sonda `ok`. Tarea 0.5 **cerrada en Chrome y en Firefox estable**. Zen sigue sin validar Firefox; la discrepancia historica del 6-8 dic sigue abierta (`resultados-manuales-0.5.md` seccion 8).
- **T06 / R-RUTAS** (ruta larga de 264 caracteres): cerrados segun tu declaracion; sin navegador/version/capa/recuento de aquella ejecucion (no se inventan). Sin cambios de codigo de rutas (`R-RUTAS-PROGRESS.md` seccion 24; `riesgo-rutas-largas.md` seccion 10; `matriz-compatibilidad.md` seccion 6).
- **Sin sesiones `.jsonl` locales** de Claude Code ni Cowork en tu Windows (`False`/`False`): `measure-sessions` no tiene entrada. **ADR-0004 y `MAX_READ_BYTES` siguen abiertos por falta de datos** (no es un "0"); 0.6 queda bloqueada con 3 salidas posibles (`protocolo-0.6.md`, "Estado v0.3.3"). Notas en ADR-0004 y ADR-0009.
- Pendientes vigentes: P11, P1/P3/P4/P5/P6/P7 segun el encargo (P4/P5 cubiertos solo para la sonda 0.5), Firefox estable vs. Zen 1.25.1b, ADR-0004, `MAX_READ_BYTES`, condiciones de uso de Anthropic.

### Codigo
- `packages/export`: `extraFiles` (entran en manifiesto y hashes, se redactan en la copia; rutas validadas, maximo 64), `notRecovered` de lista cerrada ampliada (+6 codigos: `session_files_not_exported`, `side_files_unread`, `files_skipped_sensitive`, `files_too_large`, `files_read_error`, `sessions_without_transcript`; texto libre rechazado), `counts.additionalFiles`, orden canonico de codigos, `verifyHashes` con `unlisted`. Nuevo `ExportError.code`: `invalid_extra_file`, `invalid_not_recovered_code`.
- `packages/handoff` (antes placeholder): `buildHandoff`, `buildHandoffPackage`, `findUnsafeCategories`, `NOT_RECOVERED_TEXT`. `CONTINUAR.md` y `PROMPT_CONTINUACION.txt` con solo numeros, estados y codigos; guarda que aborta ante UUID, rutas o secretos; lo no deducible sin contenido se declara NO DETERMINADO; interrupcion marcada como INFERIDA.
- `apps/extension`: `src/lib/export-panel.ts` (ZIP determinista `claude-handoff-exportacion.zip`: `INDICE.json` + `sesion-NN/`) y seccion "Exportacion local" en la pagina de diagnostico (casilla de redaccion marcada por defecto, boton de generacion/descarga, copia del prompt por sesion). Resultado solo en memoria: ni `storage` ni informe de diagnostico; la pantalla solo muestra numeros y codigos.
- `CONTENT_SCRIPT_VERSION` y versiones de los paquetes tocados: 0.3.3. Nuevo workspace `packages/handoff` en `package.json`/`package-lock.json`; **sin dependencias externas nuevas**.

### Pruebas
- Nuevas (29): `export-extras` (9), `handoff` (13), `export-panel` (6), DOM del panel (2). Total: **48 archivos / 706 pruebas** (antes 44/677). `test:ext`: 2 / 35 (sin cambios). Mutaciones: **40/40** (no se anaden M41+; las 40 de v0.3.2 siguen detectadas tras tocar `packages/export`).

### Verificacion (Linux, Node 22.23.5; **no re-ejecutada en Windows ni en navegador real**)
- `npm run check` verde; `build:ext` (chrome-mv3 y firefox-mv3); `test:ext` 2/35; `lint:ext` 0 errores, 0 avisos, 0 notas; `npm audit` 0 vulnerabilidades; `node tools/mutation-6-2.mjs` 40/40, ficheros restaurados.

### Limitaciones y lo que NO se ha demostrado
- El exportador local se probo solo con fixtures **sinteticos** y navegador simulado (jsdom): **no se ha probado en Chrome ni Firefox reales ni con sesiones reales**.
- Solo exporta lo que entra por la importacion de carpeta (Cowork / Claude Code). **No exporta chats de claude.ai**: la sonda sigue devolviendo solo forma (sin contenido) y no se ha cambiado ese flujo.
- Sin descarga de adjuntos/artefactos ni de archivos de sesion (solo inventario, declarado con codigo), sin motor de versiones (Fase 4): `CONTINUAR.md` no determina archivos finales ni versiones.
- La redaccion de secretos es heuristica y no exhaustiva; el ZIP SI contiene el contenido de las sesiones.
- `CONTINUAR.md` no resume el contenido (objetivo, decisiones, pendientes quedan como NO DETERMINADO): un resumen semantico exigiria leer contenido y es trabajo posterior.

## [0.3.2] - 2026-12-09 - Cierre de 0.5 en Chrome, T06/R-RUTAS segun el usuario; Fase 2 basica (secretos + exportador) e instrumentacion 0.6 (CODIGO) - CANDIDATA

Candidata pendiente de tu revision. Base: v0.3.1 (SHA-256 `62ECAE2B848F9E8791A8D86CF0BC6024A1FF9472010E742C9C8D40DCFFA896F1`). **La extension no cambia de comportamiento**: permisos (`storage`, `https://claude.ai/*`), CSP (`connect-src 'none'`), sin `webRequest`, sin inyeccion al mundo `MAIN`, sin fallback DOM, sin descarga de adjuntos/artefactos y nada de la sonda en `storage`; manifiestos identicos a v0.3.1 salvo `version`. Los paquetes nuevos **no estan conectados** a la extension.

### Registrado (informado por ti, M)
- v0.3.1 verificada en Windows PowerShell 5.1: 476 paquetes, 0 vulnerabilidades, 41 / 623, `test:ext` 2 / 35, lint 0/0/0, mutaciones 33/33, 175 ficheros contra el manifiesto.
- Sonda v0.3.1 en Chrome sobre el mismo chat: `veredicto de esquema: ok`; `bifurcaciones=1 raices=2 ... rama_alternativa=2`. **La hipotesis de 0.3.1 (primer prompt editado) queda confirmada**; verdad de referencia 0.5-M3 cumplida. Tarea 0.5 **cerrada en Chrome**; Firefox (M6/P4) sigue abierto.
- **T06 / R-RUTAS declarados cerrados por el usuario** (ruta larga real de 264 caracteres). Sin detalle de navegador/capa; se registra con atribucion (`R-RUTAS-PROGRESS.md` 23). Sin cambios de codigo de rutas.
- Detalle y pendientes vigentes: `docs/phase-0/resultados-manuales-0.5.md` secciones 6 y 7.

### Codigo nuevo
- `packages/secrets` (`@claude-handoff/secrets`): `redactText`, `redactDeep`, `createRedactor`. 11 familias (clave privada, Anthropic, OpenAI, AWS, GitHub, Slack, Google, JWT, Bearer, credenciales en URL, asignaciones `password/token/api_key...`). Copia redactada, idempotente, recuentos solo por categoria (nunca valor ni posicion), tolera ciclos y profundidad. **No exhaustivo**; limitacion conocida documentada y probada: contrasena asignada solo en minusculas no se detecta.
- `packages/export` (`@claude-handoff/export`): `buildExport(parseResult)` -> `HISTORIAL_COMPLETO.md/.txt`, `conversation/{messages.jsonl,branches.json,tool-events.jsonl,source-original.json}`, `export-manifest.json`, `hashes.sha256`; `verifyHashes`. Transcripcion de la rama activa + **todos** los mensajes fuera de ella; rama sin resolver declarada y sin afirmar rama; herramientas sin resultado y adjuntos no descargados declarados con codigos cerrados (`notRecovered`); manifiesto sin contenido; determinista; vallas Markdown seguras. Sin CONTINUAR.md, ZIP, descarga, motor de versiones.
- `tools/measure-sessions.mjs` + `docs/phase-0/protocolo-0.6.md` (borrador): mide tamanos de sesiones `.jsonl` imprimiendo solo numeros (instrumentacion de ADR-0004 y `MAX_READ_BYTES`; no se cambia el limite sin datos).
- `BranchPoint`, sonda y adaptadores: sin cambios respecto de v0.3.1. Dos workspaces nuevos en `package.json`/`package-lock.json`, **sin dependencias externas nuevas**.

### Pruebas
- Nuevas (54): 31 de secretos, 19 de exportador, 4 de la herramienta de medicion; mutaciones **M34-M40** (7).

### Limitaciones y lo que NO se ha demostrado
- Verificado solo en Linux (Node 22.23.5), no en Windows ni en navegador. La Fase 2 se probo solo con fixtures **sinteticos** y la salida de la sonda real, no con exportaciones de chats reales.
- El exportador no recupera adjuntos ni artefactos (solo referencias, declaradas) y no esta cableado a la UI.
- La ultima respuesta interrumpida de tu chat de prueba no se refleja aun en ninguna salida (pertenece al motor de trabajo incompleto, Fase 4).
- **Siguen abiertos:** P11, P1/P3/P4/P5/P6/P7, Firefox estable vs. Zen 1.25.1b, sesiones reales de ADR-0004 y `MAX_READ_BYTES` (tarea 0.6), condiciones de uso de Anthropic.

## [0.3.1] - 2026-12-09 - Tarea 0.5-bis: la sonda trata de forma coherente lo observado en la ejecucion real (CODIGO) - CANDIDATA

Candidata pendiente de tu revision. Base: v0.3.0 (SHA-256 `01EAD6B486341117C61AFE33E3C5FAD0A5A41C46BFA7A7CA1A00E7B1F98D04A4`). **Hito 0-B sigue APROBADO CONDICIONALMENTE; T06 SIN cerrar; R-RUTAS CRITICO y ABIERTO.** La tarea 0.6 **no** esta iniciada. Registro de la ejecucion real y diagnostico: `docs/phase-0/resultados-manuales-0.5.md`.

### Que se observo (informado por ti, nivel M; sin contenido ni UUID)
Chrome, chat de prueba real: 2 peticiones a `claude.ai` (ambas 200, 0 a otros dominios); `veredicto de esquema: partial`; 6 mensajes (3 human / 3 assistant); `bifurcaciones=0`, `ruta_activa=resolved(4)`, `fuera_de_ruta=2`; `claves: nivel_superior=12(+8 otras) mensaje=13(+0 otras)`; `claves_desconocidas=27`; sin chat abierto: `FALLO categoria=no_chat_tab peticiones=0`.

### Tres incoherencias que el informe v0.3.0 dejaba sin explicar (corregidas)
1. **`fuera_de_ruta=2` con `bifurcaciones=0`.** El adaptador `claude-web` excluia al padre nil/ausente del grafo de hijos, asi que **una bifurcacion en la raiz** (dos mensajes sin padre real, p. ej. el primer prompt editado) **no se detectaba**. Ahora varias raices = una `BranchPoint` con `parentId: null` (el tipo pasa de `string` a `string | null`; cambio compatible: el parser de Claude Code sigue produciendo `string`). Ademas, `classifyOffPath` (funcion pura, solo estructura del grafo) desglosa los mensajes fuera de ruta en `rama_alternativa`, `posterior_a_hoja` (cuelgan de `current_leaf_message_uuid`) y `desconectados` (ningun camino de padres hasta la ruta: grafo incompleto). Padre `null`, `""` o nil cuentan igual como raiz.
2. **`partial` sin motivo y `claves_desconocidas=27`.** 27 eran **ocurrencias** (mensaje x clave) de claves que el adaptador no *modela* pero que **si estan en la lista cerrada** de la sonda (`index`, `updated_at`, `truncated`, `stop_reason`, `sync_sources`, `input_mode`...): se conservan integras en `Message.raw`, no eran deriva de esquema, y aun asi degradaban el veredicto. Ahora hay tres niveles: *modelada*, *conocida sin modelar* (informativa, **no** degrada) y *fuera de lista* (senal real de deriva, **degrada**). Los recuentos de claves son de claves **distintas**; las ocurrencias solo se usan para la senal de deriva.
3. **`+8 otras` opaco.** Sigue sin publicarse ningun nombre (ADR-0012), pero ahora se publica el **tipo de valor** de esas claves (`string/number/boolean/null/array/object`, lista cerrada) y, si el veredicto es `partial`, los **motivos** (`partialReasons`, lista cerrada de 7). Las claves de nivel superior fuera de lista no degradan el veredicto (se conservan en `rawEnvelope`); las de mensaje fuera de lista, si.

### Cambios
- `packages/core`: `BranchPoint.parentId: string | null`.
- `packages/adapters-source/claude-web`: bifurcacion en la raiz; exporta `MODELED_MESSAGE_KEYS` y `classifyOffPath` / `OffPathSummary`.
- `apps/extension/src/lib/probe/`: `probe-types` (`PARTIAL_REASONS`, `VALUE_TYPES`, `MODELED_BLOCK_TYPES`; campos nuevos en `ProbeShape`), `probe-shape` (niveles de claves, motivos, desglose), `probe-public` (saneado de los campos nuevos desde listas cerradas; un resultado antiguo sin ellos se sanea a valores neutros) y texto de pantalla.
- `packages/adapters-source/claude-web`: sin otros cambios de comportamiento; en `chat-branching` el resultado es identico al de v0.3.0.
- `tools/gen-fixtures.mjs`: 3 fixtures sinteticos nuevos (`chat-root-edit`, `chat-after-leaf`, `chat-detached`); los fixtures anteriores no cambian (comprobado por hash). `tools/mutation-6-2.mjs`: M28-M33 y M19 ajustada al nuevo orden de campos.
- `CONTENT_SCRIPT_VERSION` y versiones de paquete: 0.3.1.

### Sin cambios (comprobado)
Permisos (`storage`, `https://claude.ai/*`), CSP (`connect-src 'none'`), sin `webRequest`, sin inyeccion al mundo `MAIN`, sin fallback DOM, sin descarga de adjuntos ni artefactos, nada de la sonda en `storage`. Los manifiestos de `chrome-mv3` y `firefox-mv3` son identicos a los de v0.3.0 salvo `version`. Mismas 2 URL de lista cerrada, mismo maximo de 2 peticiones.

### Verificacion (Linux, Node 22.23.5; **no re-ejecutada en Windows ni en navegador**)
- `npm ci` + `npm audit`: 0 vulnerabilidades. `npm run check`: typecheck en verde; **41 archivos / 623 pruebas** (antes 41/603; +20, en archivos existentes).
- `npm run build:ext` (`chrome-mv3` 96,15 kB, `firefox-mv3` 96,34 kB); `npm run test:ext`: **2 archivos / 35 pruebas**; `npm run lint:ext`: 0 errores, 0 avisos, 0 notas.
- `node tools/mutation-6-2.mjs`: **33/33** (M1-M27 anteriores + M28-M33), ficheros restaurados.

### Limitaciones y lo que NO se ha demostrado
- **La causa de `fuera_de_ruta=2` en tu chat real es una HIPOTESIS (INFERIDA)** compatible con las cifras (3+3 mensajes, ruta de 4, 2 fuera, 0 bifurcaciones, 1 adjunto). La correccion esta probada solo con fixtures sinteticos. **Hay que volver a ejecutar la sonda 0.3.1 en el mismo chat**: el desglose dira si es `rama_alternativa`, `posterior_a_hoja` o `desconectados`.
- No se sabe cuales son las 8 claves de nivel superior fuera de lista; solo su numero y su tipo.
- Siguen pendientes (ver `resultados-manuales-0.5.md`, seccion 5): T06 con ruta larga real (264 caracteres), R-RUTAS, P11, P1/P3/P4/P5/P6/P7, discrepancia Firefox estable vs. Zen 1.25.1b, sesiones reales de ADR-0004 y `MAX_READ_BYTES`.

## [0.3.0] - 2026-12-09 - Tarea 0.5: sonda de extraccion de claude.ai (CODIGO) - CANDIDATA

Candidata pendiente de tu revision. **Primera version con codigo nuevo desde v0.2.7.** Hito 0-B sigue APROBADO CONDICIONALMENTE; **T06 SIN cerrar; R-RUTAS CRITICO y ABIERTO**; ninguna prueba manual de 0.5 (M1-M6) esta hecha; no se ha usado ningun dato real. Propuesta aprobada: `docs/phase-0/propuesta-0.5.md`; ADR-0012.

### Que anade
- **Sonda de solo lectura** (`apps/extension/src/lib/probe/`): `probe-types` (listas cerradas), `probe-guard` (guardia de la unica via de red), `probe-shape` (informe de forma sobre el parser `claude-web`), `probe-run` (orquestador), `probe-public` (saneado y texto de pantalla).
- El script de contenido responde a `probe-run` (solo bajo peticion, solo marco principal; 0 peticiones al cargar); la pagina de diagnostico tiene una seccion "Sonda de claude.ai (tarea 0.5)" y el informe una clave nueva `probe` (`null` si no se ejecuta; `schema` sigue en `claude-handoff-diagnostics/1`, cambio aditivo).
- **Permisos y CSP sin cambios** (identicos a v0.2.9; prueba 0.5-A1). `manifest.name`/`description` y `version` (0.3.0) actualizados, porque el texto anterior decia "no lee conversaciones, no usa la red".
- Dependencia de workspace `@claude-handoff/adapter-claude-web` en la extension (sin paquetes externos nuevos).
- `tools/package-release.mjs` ya no arrastra la entrada del `RELEASE-MANIFEST.json` anterior (corrige el desfase que viste en v0.2.9).

### Cambios en pruebas existentes (controlados, aprobados en la propuesta)
- A5 (`builds.test.ts`): "ningun JS fuera de diagnostico usa fetch" -> "exactamente UNA llamada a fetch en el script de contenido y ninguna fuera de el y de la sonda `data:`"; literales permitidos nuevos: `https://claude.ai/chat/*` y `https://claude.ai/chat/...`.
- `builds-privacy.test.ts`: `location.pathname` pasa de prohibido a "exactamente 1 lectura" (solo para el UUID del chat, en memoria); el resto de prohibiciones sigue.
- `diagnostics-report-compat` y `diagnostics-public-surfaces`: la clave `probe` entra en las listas cerradas.

### Verificacion (Linux, Node 22.23.5; **no se ha re-ejecutado en Windows ni en navegador**)
- `npm ci` + `npm audit`: 0 vulnerabilidades. `npm run check`: typecheck en verde; **41 archivos / 603 pruebas** (antes 35/498; +6 archivos, +105 pruebas).
- `npm run build:ext` (`chrome-mv3` y `firefox-mv3`); `npm run test:ext`: **2 archivos / 35 pruebas** (antes 33); `npm run lint:ext`: 0 errores, 0 avisos, 0 notas.
- `node tools/mutation-6-2.mjs`: **27/27** (M1-M18 anteriores + M19-M27 de la sonda), ficheros restaurados.
- Comparacion de manifiestos con v0.2.9: identicos salvo `name`, `description` y `version`.

### No incluido / limitaciones
- **No probado contra claude.ai real.** Los endpoints candidatos vienen de documentacion y scripts de la comunidad (no oficial). Las condiciones de uso de Anthropic sobre acceso automatizado no se han revisado.
- Claves y tipos fuera de las listas cerradas solo se cuentan (`other`), no se nombran (ADR-0012).
- Si hay varias organizaciones, la sonda usa la primera y publica cuantas hay (`orgCount`); sin reintentos ni alternativas.
- Parte Firefox pendiente de P4 y de Firefox estable con version. Protocolo manual: `docs/phase-0/protocolo-0.5.md`.
- Sin descarga de adjuntos ni artefactos; sin tarea 0.6; sin cierre de T06/R-RUTAS.

## [0.2.9] - 2026-12-08 - SOLO DOCUMENTACION: cierre condicional del hito 0-B (opcion B) - CANDIDATA

Candidata pendiente de tu revision. **Hito 0-B APROBADO CONDICIONALMENTE (aprobacion expresa del usuario, opcion 11 = B: evidencia manual global R, riesgos abiertos para 0.5/0.6). T06 SIN cerrar (cierre no aprobado); R-RUTAS CRITICO y ABIERTO (cierre no aprobado).** No se ha tocado codigo, pruebas, dependencias, permisos, CSP ni builds: todos los ficheros que no son documentacion (y el `package.json` salvo su campo `version`) son identicos a v0.2.8; se comprueba comparando los hashes de `RELEASE-MANIFEST.json` de ambas versiones. Tarea 0.5 **no iniciada**.

### Entrada registrada (plantilla `plantilla-cierre-0B.md` rellenada por el usuario; nivel M solo para lo explicito)
- Chrome 158.0.8127.108 (estable). Firefox: **Zen 1.25.1b (build 20261204042412), instalacion temporal; no es Firefox estable**.
- T06 con ruta larga real y capas activas, R-RUTAS, T01-T11, P01, P7, P6 y P3: `no hecho` en ambos. P11 y P4: `no se`. **No se ha promovido ningun R a M.**
- Discrepancia registrada, sin resolver: las pruebas del 6 dic constan como "Firefox estable" sin version; la plantilla solo registra Zen.

### Decisiones registradas
- 14.1 = A (Claude Code y Cowork en el MVP por importacion manual; ADR-0010). 14.2 = A (ADR-0004 abierta hasta 0.6; nota en el ADR). 14.3 = A (`MAX_READ_BYTES` = 5 MiB mantenido; ADR-0009; `too_large` = informacion no recuperada). 15 = B (numeracion del repositorio con tabla de equivalencia; ADR-0011). 11 = B (cierre condicional).

### Documentacion actualizada
- Nuevo: `docs/phase-0/cierre-0B-respuestas-usuario.md`; `docs/decisions/0009`, `0010` y `0011`.
- `hito-0B-informe-cierre.md` (cabecera, marcas en 14.1-14.3 y 15, nueva seccion 18), `resultados-manuales-0.4.md` (seccion 9), `matriz-compatibilidad.md` (seccion 5 y celdas de navegadores), `diferencias-navegadores.md`, `riesgo-rutas-largas.md` (seccion 9), `R-RUTAS-PROGRESS.md` (cabecera y seccion 23), ADR-0004/0005/0008 (notas), `architecture.md`, README y `REPRODUCIR.md`.

### No incluido
Cierre de T06 y de R-RUTAS; tarea 0.5; cualquier cambio de codigo; alineacion de `permisos.md` ("Fase 5/6"), anotada como pendiente en ADR-0011. Esta version no se ha re-ejecutado en Windows ni en navegador.

## [0.2.8] - 2026-12-08 - SOLO DOCUMENTACION: evidencia de v0.2.7 en Windows y alineacion documental - CANDIDATA

Candidata pendiente de tu revision. **Hito 0-B NO aprobado; T06 SIN cerrar; R-RUTAS CRITICO y ABIERTO.** No se ha tocado codigo, pruebas, dependencias, permisos, CSP ni builds: todos los ficheros que no son documentacion (y el `package.json` salvo su campo `version`) son identicos a v0.2.7; se comprueba comparando los hashes de `RELEASE-MANIFEST.json` de ambas versiones. Esta version no se ha re-ejecutado en Windows ni en navegador.

### Evidencia registrada (informada por ti, nivel M)
- v0.2.7 (`claude-handoff-v0.2.7-6-2-D5-threat-model-aprobado.zip`, SHA-256 `CE7AF569383FC72EFCA97EA6269514819B0E992D7F43D1328849AE51FD6014CB`, verificado en Windows) en Windows PowerShell 5.1: `npm ci` 476 paquetes y `npm audit` 0 vulnerabilidades; `npm run check` (typecheck raiz y `apps/extension` con WXT 0.21.5, 35 archivos / 498 pruebas); `npm run build:ext` (`chrome-mv3` 71,72 kB, `firefox-mv3` 71,91 kB); `npm run test:ext` (2 archivos / 33 pruebas); `npm run lint:ext` (0 errores, 0 avisos, 0 notas); `node tools/mutation-6-2.mjs` 18/18 y ficheros restaurados.
- **P9 satisfecho** (cada comando por separado; no se informo `npm run check:all` como un unico comando).

### Documentacion actualizada
- `hito-0B-informe-cierre.md`: nueva seccion 17 (evidencia de v0.2.5-v0.2.7, estado de P1-P11, cuatro decisiones D1-D5, lo que falta); cabecera y P9 marcados; nota en 14.5.
- `resultados-manuales-0.4.md`: nueva seccion 8; P9 marcado como satisfecho.
- `riesgo-rutas-largas.md`: seccion 8 (estado v0.2.8).
- `ADR-0008`: estado actualizado (capas implementadas y validadas automaticamente; direccion aprobada); aclaracion de que el comando de la fase A es NO RECUPERADO y de que las frases de v0.2.2 sobre "pendiente de implementacion" estan superadas.
- `R-RUTAS-PROGRESS.md`: cabecera, 18.3 (estado punto por punto) y nueva seccion 22.
- `README.md`, `REPRODUCIR.md`: version y resultados de referencia.
- Nuevo `docs/phase-0/plantilla-cierre-0B.md` (una pagina para que rellenes los datos que faltan).

### No incluido
Cierre de T06, R-RUTAS o hito 0-B; tarea 0.5; cualquier cambio de codigo.

## [0.2.7] - 2026-12-08 - TAREA 6.2: D5 aplicada y TAREA 6.3 (threat-model) aprobada - CANDIDATA

Candidata pendiente de tu revision. **Hito 0-B NO aprobado; T06 SIN cerrar; R-RUTAS CRITICO y ABIERTO.** Linux, Node 22.23.5, navegador simulado; v0.2.7 sin ejecutar aun en Windows, Chrome ni Firefox. Base: v0.2.6, validada por ti en Windows PowerShell 5.1 (`npm ci`, `check` 34/478, `build:ext` Chrome y Firefox, `test:ext` 33, `lint:ext` 0 errores, `npm audit` 0, mutacion 15/15).

### Decisiones y aprobaciones aplicadas
- **D5** (aprobada): al exportar/copiar el informe publico, el `detail` de T01-T05, T07-T11 y P01 restaurados de `storage` con formato previo a 6.2 se sustituye por una frase fija con el estado (lista cerrada): `Registro <id> anterior (formato previo a 6.2): detalle original no exportado por privacidad; estado=<estado>`. Sin arrastrar detalles crudos ni mensajes truncados; redaccion de rutas (D1) intacta; pantalla y `storage` sin alterar; contrato del JSON sin cambios (mismas claves; `fmt` no sale en el informe).
- **`threat-model.md` (6.3)**: aprobado y vigente (etiqueta de borrador retirada). Alcance: esqueleto 0.4, S-01..S-19, D1-D5, `privacy.md` 8-9. Sin adelantar `packages/handoff` ni `packages/export`.

### Como se distingue un registro "antiguo" (cambio de `storage`)
- Los registros que escribe v0.2.7 llevan `fmt: "6.2"` en `storage.local.results[]` (excepto T06, que usa `legacy` de D2). Sin esa clave, o con otro valor, el registro es antiguo y se exporta con la frase fija. Un registro antiguo no recibe `fmt` al reescribirse; deja de ser antiguo al repetir la prueba.
- Un veredicto manual sobre un registro antiguo cambia el estado pero no lo rehabilita (el detail local sigue conteniendo el texto antiguo). Un `detail` vacio se exporta vacio.
- Limite: un `storage` editado a mano con `fmt: "6.2"` evita la frase fija (solo aplica el redactor de rutas); ver A11 del threat-model.

### Anadido / cambiado
- `public-output.ts`: `STORAGE_FORMAT`, `D5_IDS`, `isLegacyD5Record`, `legacyD5Detail`. `main.ts`: `legacyIds`, `fmt` en `persist()`, `setResult(..., { keepLegacy })` (repintado y veredictos manuales conservan el estado antiguo), `publicTests()`.
- Pruebas (+20; total 35 archivos / 498): `diagnostics-legacy-d5.test.ts` nuevo (16: 11 ids en pantalla/portapapeles/descarga, pantalla y `storage` intactos, nota con redactor, estado hostil, `detail` vacio, `fmt` ajeno, registro 6.2, repetir prueba, ciclo de recarga, veredicto manual, coherencia con D2 y contrato) y 4 unitarias en `public-output.test.ts`. La prueba de claves de [S-12] admite `fmt`.
- `tools/mutation-6-2.mjs`: M15 reajustada al nuevo codigo; nuevas M16 (exporta crudo), M17 (no guarda `fmt`), M18 (veredicto manual rehabilita). **18/18 detectadas en Linux.**
- Docs: `threat-model.md` (aprobado; A4/A11 actualizados), `auditoria-salidas-publicas-6.2.md` (F10, D5, S-12), `R-RUTAS-PROGRESS.md` (seccion 21), `privacy.md` 9(h), README, REPRODUCIR.
- Version raiz 0.2.7; paquetes y extension siguen en 0.2.0. Builds de Chrome y Firefox regenerados; `RELEASE-MANIFEST.json` regenerado al empaquetar.

### Resultados (Linux)
`npm run check` 35 archivos / 498 pruebas; `build:ext` (Chrome y Firefox); `test:ext` 33; `lint:ext` 0 errores, 0 avisos; `npm audit` 0 vulnerabilidades; `node tools/mutation-6-2.mjs` 18/18.

### No incluido
Cierre de T06, R-RUTAS y hito 0-B; `packages/handoff` y `packages/export`; validacion en Windows/Chrome/Firefox reales.

## [0.2.6] - 2026-12-08 - TAREA 6.2: cierre de decisiones D1-D4 y TAREA 6.3 (threat-model) - CANDIDATA

Candidata pendiente de tu revision. **Hito 0-B NO aprobado; T06 SIN cerrar; R-RUTAS CRITICO y ABIERTO.** Linux, Node 22.23.5, navegador simulado; v0.2.6 sin ejecutar aun en Windows, Chrome ni Firefox. Base: v0.2.5, validada por ti en Windows (`npm ci`, `check` 33/473, `build:ext`, `test:ext` 33, mutacion 14/14) y comprobada a mano en el navegador (`sessionIds: []`; ruta en nota -> `[ruta omitida]`).

### Decisiones cerradas
- **D1** confirmada (omision aproximada solo al exportar; `storage` intacto; avisos en `notes[]`). **D3** confirmada (`Error (categoria: ...)`; asercion de 4B.1 A.4 actualizada).
- **D2** aplicada: el `detail` de un T06 antiguo restaurado de `storage` se exporta como frase fija con el estado (`legacyT06Detail` en `public-output.ts`; uso en `publicTests()` de `main.ts`). La nota sigue la politica D1.
- **D4** aplicada: `docs/phase-0/R-RUTAS-PROGRESS.md.bak` eliminado; nuevo `tests/repo-hygiene.test.ts` (sin residuos `.bak/.orig/.rej/.tmp/~/.mutation-*` ni rutas de usuario en docs).

### Anadido / cambiado
- Pruebas (+5; total 34 archivos / 478): D2 (3: informe en pantalla y portapapeles con canario, pasa a no-antiguo tras importar, funcion pura con estado hostil), higiene (2). La prueba "T06 legacy" de `diagnostics-report-compat` cambia de aserto (ya no exporta `ok antiguo`).
- `tools/mutation-6-2.mjs`: mutacion M15 (D2); 15/15 detectadas.
- `docs/threat-model.md`: 6.3 completo para el alcance actual (amenazas A1-A11 alineadas con S-01..S-19 y `privacy.md` 8-9); **pendiente de tu aprobacion**.
- `auditoria-salidas-publicas-6.2.md`: decisiones cerradas, F8/F9 corregidos, propuesta **D5** abierta (detalles antiguos de las demas pruebas); `privacy.md` 9 ampliado.
- Version raiz 0.2.6; paquetes y extension siguen en 0.2.0. Builds regenerados.

### No incluido
Aplicar D5; cierre de T06, R-RUTAS y hito 0-B; `packages/handoff` y `packages/export`.

## [0.2.5] - 2026-12-08 - TAREA 6.2: auditoria de salidas publicas y canarios (6.3 en borrador) - CANDIDATA

Candidata pendiente de tu revision. **Hito 0-B NO aprobado; T06 SIN cerrar; R-RUTAS CRITICO y ABIERTO.** Linux, Node 22.23.5, navegador simulado; sin ejecutar en Windows, Chrome ni Firefox.

### Anadido
- `docs/phase-0/auditoria-salidas-publicas-6.2.md`: inventario S-01..S-19, hallazgos F1-F9, decisiones D1-D4, politica de metadatos.
- `apps/extension/src/lib/public-output.ts`: errores por categoria de lista cerrada y omision aproximada de rutas en texto libre.
- 54 pruebas de canario (ver `R-RUTAS-PROGRESS.md` 19.3) y `tools/mutation-6-2.mjs` (14 mutaciones, 14/14 detectadas).
- `docs/threat-model.md`: BORRADOR 6.3 alineado con el inventario; `privacy.md` punto 9.

### Cambiado
- `main.ts`: `alert`, `console.error`, detalles de T03/T09 y mensajes de permisos ya no muestran mensajes de error ni objetos; `detail` y `note` del informe pasan por el redactor de rutas; textos nuevos de aviso. Contrato JSON: misma forma.
- `tools/package-release.mjs` y `tools/gen-fixtures.mjs`: sin rutas absolutas en su salida.
- Prueba 4B.1 A.4: el `alert` ya no contiene el mensaje original (decision D3).
- Version raiz 0.2.5; paquetes y extension siguen en 0.2.0. `README.md` y `docs/REPRODUCIR.md`: recuentos.

### Validacion ejecutada (Linux; automatica)
`npm run check` (33 archivos, 473 pruebas), `npm run test:ext` (33), ver 19.3. 

### No incluido
Cierre de 6.3, T06, R-RUTAS, hito 0-B; `packages/handoff` y `packages/export`.

## [0.2.4] - 2026-12-08 - Cierre de la TAREA 5 (documentacion) y TAREA 6.1 (privacidad: sessionIds) - CANDIDATA

Candidata pendiente de tu revision. **Hito 0-B NO aprobado; T06 SIN cerrar; R-RUTAS CRITICO y ABIERTO.** Sin ejecutar en Windows, Chrome ni Firefox en esta entrega (Linux, Node 22.23.5, navegador simulado).

### Cierre de la TAREA 5 (solo documentacion y decisiones)
- Resultados de validacion de v0.2.3 informados por el usuario (Windows): `npm ci`, `check` (25/413) y `test:ext` (25) en verde; recuento externo validado a mano en la UI (9/0 info; discrepancia FAIL; errores>0 y entradas invalidas unverified; solo en memoria). Nivel M: `resultados-manuales-0.4.md` seccion 7.
- Comando PowerShell de la fase A: **NO RECUPERADO** (`faseA-validacion-comando-recuento.md` seccion 6; nota de la UI).
- Decision firme: el recuento externo **no se exporta** al JSON publico ni a `storage`.
- Estado de lo que falta para T06, R-RUTAS y hito 0-B: `R-RUTAS-PROGRESS.md` 18.3, `hito-0B-informe-cierre.md` seccion 16 y `riesgo-rutas-largas.md` seccion 7.

### Anadido (TAREA 6.1)
- `apps/extension/src/lib/summary.ts`: `toPublicImportSummary`. Los `sessionIds` reales no se muestran ni se exportan; el fixture sintetico (`local_s1`) se conserva.
- `apps/extension/src/entrypoints/diagnostics/main.ts`: usa solo el resumen publico (pantalla e informe); nota nueva en el informe; texto de UI del comando actualizado a "NO RECUPERADO".
- Pruebas: `test/unit/summary-public.test.ts` (4) y `test/dom/diagnostics-privacy-canary.test.ts` (2). Mutacion comprobada.
- Documentacion: `privacy.md` punto 8; definicion de la TAREA 6 (alcance, archivos, criterios) en `R-RUTAS-PROGRESS.md` 18.4.

### Cambiado
- Version raiz 0.2.4 (`package.json`, `package-lock.json`); paquetes y extension siguen en 0.2.0. Los builds se regeneraron con `npm run build:ext`.
- `README.md` y `docs/REPRODUCIR.md`: version y recuentos (27 archivos, 419 pruebas en Linux).
- Contrato `claude-handoff-diagnostics/1`: misma forma; solo cambia el valor de `importSummary.sessionIds` (vacio salvo fixture sintetico) y se anade una nota.

### Validacion ejecutada (Linux; automatica)
- `npm run check`: exit 0; 27 archivos, 419 pruebas; typecheck correcto.
- `npm run build:ext` exit 0; `npm run lint:ext` 0 errores, 0 avisos, 0 notificaciones; `npm audit` 0 vulnerabilidades.
- `test:ext` **no ejecutado** (mi copia no incluye `apps/extension/test/build/`): ejecutalo en tu Windows; si extraes este ZIP en una carpeta nueva, copia antes ese directorio desde tu base.

### No incluido
- TAREA 6.2 y 6.3 completas; cierre de T06/R-RUTAS; aprobacion del hito 0-B; tarea 0.5; `packages/handoff` y `packages/export`; decisiones de la seccion 14 del informe de cierre.

## [0.2.3] - 2026-12-08 - R-RUTAS: cierre de 4B.1 y TAREA 5 (recuento externo en T06) - CANDIDATA

Candidata pendiente de tu revision. **Hito 0-B NO aprobado; T06 SIN cerrar; R-RUTAS sigue CRITICO y ABIERTO.** No se ha ejecutado nada en Windows, Chrome ni Firefox en esta entrega (Linux, Node 22, navegador simulado en jsdom).

### Corregido (pruebas de 4B.1)
- `apps/extension/test/dom/page-harness.ts`: el mock de `chrome` se instala una sola vez y lee un `currentStore` reasignado en cada `loadPage()`. Causa: `wxt/browser` esta externalizado y `vi.resetModules()` no lo reevalua, asi que `browser` quedaba atado al storage del primer test del fichero (18 pruebas fallaban). `installChrome` se exporta.
- `apps/extension/test/dom/diagnostics-verdicts-page.test.ts`: su `install()` usa `installChrome` del harness (un unico mock).
- No se modifico codigo de produccion para esta correccion.

### Anadido (TAREA 5, primera parte: entrada del recuento externo)
- `apps/extension/src/entrypoints/diagnostics/main.ts`: en la tarjeta T06, dos campos (archivos encontrados por el comando externo y errores del comando) y el boton "Aplicar recuento externo". Usa `compareCounts`/`describeCountComparison` ya existentes y recalcula el veredicto AUTOMATICO con `composeT06Auto({ counts })`; al cambiar el automatico se reinicia el manual (como una importacion nueva). Campos vacios o invalidos = `unverified`; errores del comando > 0 = `unverified`; discrepancia = FAIL automatico (un PASS manual no lo oculta). La coincidencia se muestra con el aviso "no demuestra lectura correcta".
- El recuento vive solo en memoria: no se persiste, no entra en el JSON publico ni en `report.ts`. Una importacion nueva lo descarta.
- `apps/extension/test/dom/diagnostics-external-count.test.ts`: 13 pruebas sobre la pagina real (sin importar, 9/9, 8 vs 9, errores>0, entradas invalidas, vacio, reinicio del manual, importacion nueva, privacidad). Comprobado por mutacion: quitar `counts` de `composeT06Auto` hace fallar 3.

### Validacion ejecutada (Linux, Node 22.23.5, npm 10.9.9; automatica)
- `npm run check`: exit 0; 25 archivos, 413 pruebas; typecheck correcto.
- `npm run build:ext`: correcto (Chrome y Firefox). `npm run lint:ext` (web-ext): 0 errores, 0 avisos, 0 notificaciones. `npm audit`: 0 vulnerabilidades.
- `npm run test:ext`: **no ejecutable** con el ZIP de contexto recibido (no incluye `apps/extension/test/build/`); sin verificar.

### No incluido
- **Texto del comando PowerShell validado en la fase A: NO recuperado y NO escrito en el repositorio** (ver `faseA-validacion-comando-recuento.md`, seccion 6). Pendiente de que lo aportes o aceptes documentarlo como no recuperado.
- Exportar el recuento al informe, cambios de permisos/CSP/dependencias, cierre de T06 o R-RUTAS, aprobacion del hito 0-B, cambio del limite de 5 MiB.

## [0.2.2] - 2026-12-06 - Registro del riesgo de rutas largas (R-RUTAS) y direccion tecnica aprobada

SOLO DOCUMENTACION Y METADATOS DE VERSION. El codigo, las pruebas, los builds y los fixtures son **identicos a v0.2.1/v0.2.0** (comprobado con `diff -rq`).
Es una **candidata**: pendiente de tu revision. El hito 0-B **no esta aprobado**, T06 **no esta cerrado**, R-RUTAS sigue **critico y abierto**, P11 sigue **pendiente**. No se ha iniciado la v0.2.3 ni la tarea 0.5.

### Revision 2 (misma version 0.2.2, ZIP con etiqueta `rev2`)
Solo dos correcciones en `docs/phase-0/hito-0B-informe-cierre.md`: (1) aclaracion en la seccion 1 de que su recomendacion y opciones de cierre son anteriores a v0.2.2 y de que el estado vigente esta en las secciones 13-15; (2) en la tabla de la seccion 15, la fila "Redaccion y escaneo de secretos" pasa de "Confirmada en numero" a "Coincidencia parcial de numeracion; alcance no equivalente". Ademas se regenera `RELEASE-MANIFEST.json`. Sin otros cambios; la version no se incrementa (la 0.2.3 sigue sin iniciarse).

### Anadido
- `docs/phase-0/riesgo-rutas-largas.md`: T06 fallo con ruta larga en Chrome (error visible) y Firefox (omision silenciosa); paso con ruta corta. Mecanismo no demostrado.
- `docs/phase-0/faseA-validacion-comando-recuento.md`: plantilla de recuento validada en Windows PowerShell 5.1 (`archivos: 9 errores: 0`, nivel M). El texto exacto del comando queda pendiente de incorporar.
- `docs/decisions/0008-completitud-importacion-manual.md`: direccion tecnica aprobada (tres capas), **pendiente de implementacion**.
- `hito-0B-informe-cierre.md`: discrepancias documentales registradas (alcance de Cowork/Claude Code, tabla de equivalencia de fases, limite de 5 MiB, ADR-0004 abierta) **sin decidir nada**.

### Cambiado
- Estado de pruebas: P2 respondida para Chrome y Firefox en **ruta corta**; anadido P11; P1 y P3-P10 conservan su estado. Matriz, diferencias, protocolo, plantilla y resultados actualizados.
- `package.json` y `package-lock.json` (solo las dos cadenas de version de la raiz): 0.2.2. Los paquetes y la extension siguen en 0.2.0.
- `README.md` y `docs/REPRODUCIR.md`: version, ruta de ejemplo y aviso de rutas largas.

### No incluido
- Implementacion de las tres capas, cambio del limite de 5 MiB, decision sobre el alcance de Cowork/Claude Code, cambio de numeracion de fases, cierre de T06/R-RUTAS, aprobacion del hito 0-B.

## [0.2.1] - 2026-12-06 - Registro de pruebas manuales e informe de cierre del hito 0-B

SOLO DOCUMENTACION. El codigo y los builds son **identicos a v0.2.0** (comprobado con `diff -rq`; los paquetes y la extension siguen en 0.2.0).
El hito 0-B **no esta aprobado**: espera tu revision. La tarea 0.5 **no se ha iniciado**.

### Anadido
- `docs/phase-0/resultados-manuales-0.4.md`: lo que informo el usuario, lo que no, y niveles de evidencia (A/M/R/P/X).
- `docs/phase-0/matriz-compatibilidad.md`: compatibilidad por navegador y por funcion; verificado (M) solo "carga y funciona" en Chrome y Firefox estable.
- `docs/phase-0/hito-0B-informe-cierre.md`: informe de cierre, requisitos pendientes P1-P10, riesgos para 0.5 y opciones de decision.

### Cambiado
- `docs/phase-0/diferencias-navegadores.md`: estado actualizado (sin celdas observadas aun).
- Version del repositorio raiz a 0.2.1 (nombre del ZIP).

## [0.2.0] - 2026-12-06 - Hito 0-B candidato (tarea 0.4)

Entrega para PRUEBA MANUAL. El hito 0-B **no esta aprobado**: faltan T01-T11 en navegador. No se ha iniciado la tarea 0.5.

### Anadido
- `apps/extension`: esqueleto MV3 con WXT 0.21.5 (builds `chrome-mv3` y `firefox-mv3`, mismo JS). Permisos: solo `storage` y host `https://claude.ai/*`.
- CSP `connect-src 'none'`; sin conexiones externas; no lee conversaciones ni datos reales.
- Pagina de diagnostico: permisos declarados vs concedidos, pruebas T01-T11 y P01, importacion manual de carpeta (sin leer ficheros sensibles), ZIP de prueba con hash conocido, informe JSON sin rutas ni contenido.
- `isSensitivePath` exportado desde el adaptador de Cowork (la UI no lee ficheros sensibles).
- Pruebas: 133 unitarias/de humo (`npm test`) y 25 sobre los builds (`npm run test:ext`); `web-ext lint` sin avisos; `npm audit` 0.
- Scripts: `build:ext`, `test:ext`, `lint:ext`, `check:ext`, `check:all`.
- Documentacion: `docs/permisos.md`, `docs/phase-0/protocolo-0.4.md`, `diferencias-navegadores.md`, `plantilla-resultados-0.4.md`, `hito-0B-resultados-automaticos.md`, ADR-0006 y ADR-0007.

### Cambiado
- Versiones de todos los paquetes a 0.2.0. `typecheck` incluye ahora la extension.
- `web-ext` fijada en 10.8.0 (10.9.0 trae 3 avisos moderados de `npm audit`). `package-lock.json` regenerado con instalacion limpia.

### Corregido
- Origen de URLs `chrome-extension://` calculado como `null` en algunos motores: ahora protocolo + host.

### No incluido
- Tarea 0.5 (sondas contra claude.ai) y siguientes. Nada probado aun en Chrome, Firefox ni Zen.

## [0.1.1] - 2026-12-06 - Cierre del Hito 0-A

Hito 0-A **aprobado por el usuario** tras ejecutar las comprobaciones en Windows 11 (Node 24.15.0, npm 11.12.1, Vitest 5.1.2: 5 archivos y 88 pruebas superados; `npm audit`: 0 vulnerabilidades; datos informados por el usuario).

### Cambiado
- Vitest `^3.0.0` -> `^5.1.2` (5.1.2 instalado; requiere Node `^22.12 || ^24 || >=26`). Sin cambios en codigo ni pruebas: 88/88 tambien en Linux con Node 22.23.5.
- Versiones de los paquetes del workspace a 0.1.1.

### Anadido
- `package-lock.json` (versionar). `npm ci` reproduce las versiones exactas; no probado aun con `npm ci` en Windows.
- `npm run env-report` (resumen de entorno sin datos personales) y `npm run audit`.
- `docs/REPRODUCIR.md` y `docs/phase-0/hito-0A-cierre.md` (resultados en Windows 11, auditoria, tabla de entregas con hash de la v0.1.0).

### Sin cambios
- La entrega `claude-handoff-v0.1.0-hito-0A.zip` se conserva intacta.
- Limitaciones y lo no demostrado: ver `docs/phase-0/hito-0A-resultados.md`.

## [0.1.0] - 2026-12-06 - Hito 0-A (Fase 0, tareas 0.1 a 0.3)

Primera entrega. Incluye solo lo que se puede probar sin navegador ni datos reales.

### Anadido
- 0.1 Repositorio: npm workspaces, TypeScript estricto, Vitest, licencia MIT provisional, `.gitignore` que excluye `fixtures/real/`, script de empaquetado que nunca sobrescribe entregas.
- Nucleo neutral respecto al proveedor (`@claude-handoff/core`): esquema (`Conversation`, `Message` como grafo, `ContentBlock`, `ToolEvent`), `Evidence` con certeza `confirmed|inferred|unknown|unrecoverable`, contratos `SourceAdapter`/`DestinationAdapter`, SHA-256, normalizacion de rutas Windows/POSIX, emparejado de herramientas.
- 0.2 Fixtures SINTETICOS (`fixtures/synthetic/`, generados por `tools/gen-fixtures.mjs`): chat web con ramas, con archivos y con grafo roto; sesiones Claude Code (basica y de ediciones); arbol Cowork local.
- 0.3 Parsers: Claude Web (arbol, rama activa), Claude Code (JSONL tolerante), Cowork (importacion manual de carpeta, audit.jsonl, transcript anidado, inventario outputs/uploads), motor de archivos (replay de Write/Edit/MultiEdit/create_file/str_replace/heredocs, mutaciones opacas).
- 88 pruebas unitarias y de contrato sobre fixtures sinteticos.

### Corregido durante el desarrollo
- Referencia inversa incorrecta en la expresion de heredocs (`<<-EOF` no se detectaba); la detecto una prueba.

### No incluido (siguientes tareas de la Fase 0)
- 0.4 esqueleto MV3, 0.5 sondas autenticadas, 0.6 shape-report/anonimizacion, 0.7 prueba de handoff, 0.8 auditoria de licencias, 0.9 informe final.
- Nada se ha probado en Chrome ni en Firefox/Zen. Nada se ha probado con datos reales.

## [Sin version] - Fase 4, primer corte: `packages/version-engine` (NO probado)
- Nuevo `rankFileVersions`/`rankAll`: version actual y final con puntuacion explicable, estados `determined/ambiguous/undetermined`, confianza y `requiresReview`. Final solo con senal explicita (Claude/usuario); posibles borrados fuerzan revision. No conectado a la UI ni a `CONTINUAR.md`.
- Falta: `npm install` para registrar el workspace en `package-lock.json`, ejecutar `vitest run packages/version-engine` y `tsc`.
- `packages/handoff`: `buildHandoffPackage` ejecuta `reconstructFiles` + `rankAll`; `CONTINUAR.md` gana la seccion 5 "Archivos y versiones" (solo recuentos; el resto se renumera) y el prompt incluye el resumen. `HandoffState.fileVersions`, `summarizeRankings`, opciones `versionSignals` y `cwd`. Nuevas dependencias de workspace, sin externas.
- `packages/secrets`: redacta `password/passwd/pwd` con valor solo-minusculas si hay `=` o comillas (antes limitacion conocida); marcadores y prosa excluidos. Sin ejecutar mutaciones.
- Sonda 0.5 ampliada (`probe-shape/types/public`): `artifactDetail` con solo recuentos y claves de lista cerrada (presencia de claves en referencias de archivo, indicio de url/asset, contenido extraido, comandos de la herramienta `artifacts`, ids con varias operaciones). Sin permisos, URL ni peticiones nuevas. Probada solo con fixtures; el resultado real esta pendiente de ejecucion manual.
- Adjuntos: `file_ref.content` (core) se rellena con `extracted_content` (adaptador claude-web) y `buildExport` escribe el texto en `files/uploads/NNN-nombre.txt` (nombre saneado, redactado, con hash); `counts.uploadsExtractedText`. El original NO se descarga: `attachments_not_downloaded` se mantiene. Verificado con 578 pruebas unitarias; esquema real confirmado en 2 chats (sin URL/asset).
- Fase 3: boton "Exportar chat abierto de claude.ai" en diagnostics. Nuevo mensaje `chat-export` (content.ts), `fetchChatDetail` (mismas 2 URL/guardia que la sonda), `lib/web-export.ts` (ZIP con historial, texto de adjuntos, CONTINUAR.md y prompt). Sin permisos nuevos. Probado con fixtures (2 pruebas nuevas, 527 en extension, build OK); NO probado aun en navegador real.
- `handoff`: el paquete incluye `files/versions/` (una ruta por version reconstruida, `.txt`), `files/INDICE_ARCHIVOS.json` (todas las operaciones, con motivo si no hay contenido) y `files/final/` solo con senal explicita. Limite 56 versiones por paquete (resto indexado como `limite_de_ficheros`). Texto de `attachments_not_downloaded` aclarado. 719 pruebas OK; sin probar en navegador.
