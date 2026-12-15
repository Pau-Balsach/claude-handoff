# Resultados manuales de la tarea 0.5 (sonda de claude.ai) y ajuste 0.5-bis

Origen: ejecucion de la sonda de v0.3.0 en **Chrome** contra un chat de prueba real de `claude.ai`, informada por el usuario (nivel **M** solo para lo explicitamente informado). No contiene contenido, titulos ni UUID. Version que lo atiende: **v0.3.1**.

## 1. Lo informado (v0.3.0, Chrome)
| Prueba | Resultado informado | Esperado | Estado |
|---|---|---|---|
| 0.5-M2 Red | 2 peticiones a `claude.ai` (`organizations` y detalle con `?tree=True&rendering_mode=messages&render_all_tools=true`), ambas 200; **0** a otros dominios | 2 / 0 | cumple (M) |
| 0.5-M5 fallo provocado | sin chat abierto: `FALLO categoria=no_chat_tab peticiones=0` | categoria cerrada, 0 peticiones | cumple (M) |
| 0.5-M1 resultado | `veredicto de esquema: partial` (2 peticiones, 1 organizacion, 6357 bytes) | `ok` o categoria | `partial` sin motivo visible |
| 0.5-M3 recuentos | 6 mensajes (3 human / 3 assistant / 0 otros); `bloques: text=6`; herramientas 0; `files=0 files_v2=0 attachments=1`; indicios de artefactos 0 | vs verdad de referencia del usuario | **no comparado** con la verdad de referencia (no consta) |
| 0.5-M4 claves | nivel superior 12(+8 otras); mensaje 13(+0 otras); `claves_desconocidas=27`; `bloques_desconocidos=0`; sin avisos | - | explicado en 3 |
| Parser | entrada=6 mapeados=6 conservados=0 malformados=0 invariante=ok | invariante ok | cumple (M) |
| Rama | bifurcaciones=0 ruta_activa=resolved(4) fuera_de_ruta=2 | coherente | **incoherente en v0.3.0** (ver 2) |

**No hecho / no informado:** Firefox (P4, Firefox estable con version), la verdad de referencia del chat (cuantas ediciones/regeneraciones hiciste), tool-use real (el chat no tenia herramientas ni artefactos), M6. **No se promueve ningun R a M.**

## 2. Diagnostico (INFERIDO; no confirmado)
- `fuera_de_ruta=2` con `bifurcaciones=0` es imposible si todas las raices hubieran sido tratadas como nodos del grafo. v0.3.0 excluia al padre nil/ausente del mapa de hijos, de modo que **dos raices** (p. ej. un primer prompt editado: dos mensajes human sin padre real, cada uno con su respuesta) no formaban bifurcacion. Las cifras (3+3 mensajes, ruta de 4, 2 fuera) encajan con "primer prompt editado + 2 turnos mas", pero **tambien** encajan con "la hoja actual no es el ultimo mensaje" (2 mensajes posteriores a la hoja) o con un grafo incompleto. Con v0.3.0 los tres casos eran indistinguibles.
- `claves_desconocidas=27` contaba ocurrencias de claves **de la lista cerrada** que el adaptador no modela (6 mensajes x ~4-5 claves = 27 es coherente con 13 claves de mensaje observadas, de las que el adaptador modela 9 como maximo). No era deriva de esquema; se conservan en `Message.raw`.
- `partial` degradaba por esa causa. Con la nueva regla el mismo chat daria `ok` salvo que el desglose revele mensajes `desconectados`.

## 3. Que hace v0.3.1 (ver CHANGELOG)
Bifurcacion en la raiz como `BranchPoint` con `parentId: null`; desglose `rama_alternativa / posterior_a_hoja / desconectados`; claves en tres niveles (modelada / conocida sin modelar / fuera de lista) con recuentos de claves distintas; tipos de valor de las claves fuera de lista y `partialReasons` (listas cerradas). Nada de contenido ni nombre fuera de lista llega al informe (canarios M30, M32).

## 4. Que hay que hacer con v0.3.1 (manual, tuyo)
1. Recompilar (`npm ci`, `npm run build:ext`), recargar la extension y **F5 en la pestana de claude.ai**.
2. Ejecutar la sonda en el **mismo chat** y pegar el informe. Se esperan lineas nuevas: `rama: bifurcaciones=.. raices=.. ... (rama_alternativa=.. posterior_a_hoja=.. desconectados=..)` y `claves: ... conocidas_sin_modelar=..`.
3. Anotar la verdad de referencia del chat (si editaste el primer mensaje, cuantas regeneraciones, el adjunto). Con eso se puede cerrar 0.5-M3 y confirmar o descartar la hipotesis de la seccion 2.
4. Si `veredicto` sigue en `partial`, el texto trae `(motivos: ...)`. Si hay `+N fuera de lista`, los tipos indican si son cadenas, objetos, etc. **Sigue sin publicarse ningun nombre** (ADR-0012); si hiciera falta conocerlos para modelar el esquema, se propondra aparte como opt-in, no se ha implementado.

## 5. Pendientes explicitos para la tarea 0.6 y el camino critico (NO resueltos por esta version)
- **T06** con ruta larga real (264 caracteres): sin cerrar. **R-RUTAS**: CRITICO y ABIERTO.
- **P11** y **P1 / P3 / P4 / P5 / P6 / P7**: pendientes (en este registro no consta ninguna ejecucion nueva).
- **Discrepancia Firefox estable vs. Zen 1.25.1b (build 20261204042412, instalacion temporal)**: sin resolver; Zen no valida Firefox estable. La parte Firefox de 0.5 depende de P4 y de Firefox estable con version.
- **Sesiones reales de ADR-0004** (fuente canonica de Cowork) abiertas hasta 0.6.
- **`MAX_READ_BYTES`** (5 MiB, ADR-0009) y `MAX_PROBE_BYTES` (32 MiB, provisional, D-0.5-5): sin medir con datos reales. El detalle de tu chat de prueba ocupo 6357 bytes: es un dato, no una medida representativa.
- Sin probar contra `claude.ai` real: herramientas (`tool_use`), artefactos, adjuntos con `files`/`files_v2`, varias organizaciones y chats grandes. Las condiciones de uso de Anthropic sobre acceso automatizado siguen sin revisar.

---

## 6. Resultados de v0.3.1 (informados por el usuario; actualizacion del 2026-12-09)

### 6.1 Verificacion en Windows PowerShell 5.1 (M, informada)
`npm ci` / `npm audit`: 476 paquetes, 0 vulnerabilidades. `npm run check:all`: typecheck verde, **41 archivos / 623 pruebas**, `build:ext` (chrome-mv3 y firefox-mv3), `test:ext` **2 / 35**, `lint:ext` 0 errores, 0 avisos, 0 notas. `node tools/mutation-6-2.mjs`: **33/33**, ficheros restaurados. Paquete v0.3.1: 175 ficheros contra `RELEASE-MANIFEST.json`.

### 6.2 Sonda v0.3.1 en Chrome, mismo chat de prueba (M, informada) - 0.5-M1..M5
```text
veredicto de esquema: ok | peticiones=2 organizaciones=1 bytes=6357
mensajes: total=6 human=3 assistant=3 otros=0
rama: bifurcaciones=1 raices=2 ruta_activa=resolved(4) fuera_de_ruta=2 (rama_alternativa=2 posterior_a_hoja=0 desconectados=0)
bloques: text=6
herramientas: total=0 emparejadas=0 errores=0 | (ninguno)
referencias de archivos: files=0 files_v2=0 attachments=1
indicios de artefactos (INFERIDO): herramienta_artifacts=0 creacion_de_archivos=0
claves: nivel_superior=12(+8 fuera de lista; tipos: boolean=6 string=1 array=1) mensaje=13(+0 fuera de lista; tipos: (ninguno); conocidas_sin_modelar=5)
parser: entrada=6 mapeados=6 conservados=0 malformados=0 invariante=ok bloques_sin_mapear=0(conocidos=0) claves_de_mensaje_fuera_de_lista=0 avisos: (ninguno)
```
- **La hipotesis de la seccion 2 queda CONFIRMADA** para este chat: era una bifurcacion en la raiz (primer prompt editado). `fuera_de_ruta=2` es `rama_alternativa`, no `posterior_a_hoja` ni `desconectados`. El veredicto pasa de `partial` (v0.3.0) a `ok`.
- **Verdad de referencia (0.5-M3), informada por el usuario:** 6 mensajes (3 human / 3 assistant), con una edicion inicial que explica las 2 raices y los 2 mensajes de rama alternativa; 1 adjunto (`attachments=1`); la ultima respuesta quedo interrumpida. **Recuentos coherentes con el informe: 0.5-M3 se da por cumplido en Chrome.**
- Observacion (INFERIDA, no verificada): `conocidas_sin_modelar=5` es coherente con 13 claves de mensaje de las que el adaptador modela 8 presentes (`index`, `updated_at`, `truncated`, `stop_reason`, `sync_sources`, `input_mode` y similares serian las no modeladas; el recuento exacto depende del chat). Las 8 claves de nivel superior fuera de lista son 6 booleanos, 1 cadena y 1 array: siguen sin nombre (ADR-0012) y se conservan en `rawEnvelope`.
- La ultima respuesta interrumpida **no se refleja** en el informe de la sonda (la sonda no mira estados de finalizacion); el detalle recibido no se ha analizado a ese nivel. Pendiente para el motor de trabajo incompleto (Fase 4).

### 6.3 T06 / R-RUTAS (informado por el usuario)
El usuario informa de que el flujo con **ruta larga real de 264 caracteres** se comprobo y funciona correctamente, y declara **T06 y R-RUTAS resueltos y cerrados**. Se registra asi, con su atribucion. **No se han aportado** el navegador, la version, el SO/capa de rutas ni el recuento exacto observado en esa ejecucion; no se reconstruyen ni se inventan. Si se quiere una pista de auditoria, anotar esos datos en `R-RUTAS-PROGRESS.md` seccion 23. Esta version **no cambia codigo** relacionado con rutas.

### 6.4 Estado de la tarea 0.5
**Cerrada para Chrome** (M1-M5 cumplidos con v0.3.1). **No cerrada la parte Firefox** (0.5-M6 / P4): sigue dependiendo de Firefox estable con version exacta.

## 7. Pendientes abiertos vigentes (a fecha de v0.3.2)
- **P11** y **P1 / P3 / P4 / P5 / P6 / P7**: sin ejecutar ni cerrar.
- **Discrepancia Firefox estable vs. Zen 1.25.1b** (incluye el permiso de `claude.ai` en Firefox / P4 y la version exacta de Firefox estable).
- **Mediciones con sesiones reales** para **ADR-0004** y **`MAX_READ_BYTES`** (tarea 0.6). Instrumentacion nueva en v0.3.2: `node tools/measure-sessions.mjs <directorio>` (solo numeros); procedimiento en `protocolo-0.6.md`.
- Revision de las condiciones de uso de Anthropic sobre acceso automatizado.
- Sin probar contra `claude.ai` real: `tool_use`, artefactos, adjuntos con `files`/`files_v2`, varias organizaciones, chats grandes.
- Cerrados: T06 y R-RUTAS (segun el usuario, 6.3); 0.5 en Chrome.

---

## 8. Cierre de 0.5 en Firefox estable y datos de entorno (informados por el usuario; v0.3.3, 2026-12-09)

Todo lo de esta seccion es **informado por el usuario** (nivel **M atribuido**). No se aportaron capturas ni el texto del informe; no se reconstruye nada mas alla de lo que se afirmo.

### 8.1 0.5-M6 / P4 en Firefox estable
| Dato | Valor informado | Nivel |
|---|---|---|
| Navegador | **Firefox estable 162.0 (64-bit)** (no Zen) | M (P5: version exacta ya registrada) |
| 0.5-M6 / P4 (sonda y permiso de `claude.ai` en Firefox) | **cubierto**; informe de la sonda `ok` | M |
| Detalle del informe (peticiones, recuentos, ramas, claves) | **no aportado** en este registro | sin dato |

Con esto la tarea 0.5 queda **cerrada en Chrome y en Firefox estable 162.0 (64-bit)**. Alcance de la afirmacion: la sonda de solo lectura con el chat de prueba del usuario. No amplia nada mas: `tool_use`, artefactos, adjuntos con `files`/`files_v2`, varias organizaciones y chats grandes siguen **sin probar contra `claude.ai` real**.

### 8.2 T06 / R-RUTAS
Se mantiene lo de la seccion 6.3: ruta larga real de **264 caracteres** comprobada por el usuario, **T06 y R-RUTAS resueltos y cerrados** (atribucion al usuario; sin navegador, version ni capa de rutas en aquel registro). Codigo de rutas **sin cambios** entre v0.2.9 y v0.3.3. Con Firefox estable ya identificado (162.0), si se quiere pista de auditoria de la ejecucion de 264 caracteres, anotar los datos en `R-RUTAS-PROGRESS.md` seccion 24; no se rellenan aqui.

### 8.3 Entorno Windows sin sesiones locales
En el Windows PowerShell del usuario **no existen carpetas locales con sesiones `.jsonl` de Claude Code ni de Cowork** (informado como `False` para ambas). Consecuencias, sin extrapolar:
- `node tools/measure-sessions.mjs` **no tiene nada que medir** en ese equipo: **no hay datos reales** para **ADR-0004** (fuente canonica de Cowork) ni para **`MAX_READ_BYTES`** (5 MiB, ADR-0009). Siguen abiertos, y ni el limite ni la regla de deduplicacion se tocan sin datos.
- No prueba que esas sesiones no existan en otros equipos o rutas (por ejemplo `CLAUDE_CONFIG_DIR` o otra maquina): solo que no estan en ese Windows.
- El camino de importacion de Claude Code/Cowork sigue probado solo con fixtures **sinteticos**.

### 8.4 Pendientes vigentes (a fecha de v0.3.3)
- **P11** y **P1 / P3 / P4 / P5 / P6 / P7**: constan como pendientes en el encargo, salvo lo cubierto arriba (P4/P5 para la sonda de 0.5 en Firefox 162.0). No se promueve ningun otro R a M.
- **Firefox estable vs. Zen 1.25.1b**: Zen no valida Firefox. La validacion de 8.1 cubre solo 0.5-M6/P4 en Firefox 162.0; la discrepancia historica del 6-8 dic (que navegador se uso para T01-T11 en Firefox) **sigue sin resolverse**.
- **ADR-0004** y **`MAX_READ_BYTES`**: pendientes de datos reales (8.3).
- **Condiciones de uso de Anthropic** sobre acceso automatizado: sin revisar.
- Cerrados: 0.5 (Chrome y Firefox estable 162.0), T06 y R-RUTAS (segun el usuario).
