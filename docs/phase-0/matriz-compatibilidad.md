# Matriz de compatibilidad (actualizada 2026-12-08, v0.2.9 de la documentacion; codigo y builds = v0.2.0 en la extension; ver seccion 5)

Regla del proyecto: **no se declara compatible una funcion o navegador sin una prueba que lo respalde.** Aqui solo aparece como
**verificado manual (M)** lo que el usuario confirmo de forma explicita. Niveles A / M / R / P / X: ver `resultados-manuales-0.4.md`.

## 1. Compatibilidad declarada
| Navegador | Estado | Alcance de la afirmacion |
|---|---|---|
| **Chrome 158.0.8127.108** (estable; el 6 dic constaba .107) | **Verificado manualmente (M)**: la extension v0.2.0 carga y funciona | Solo esa afirmacion general. Ninguna funcion concreta se declara compatible hasta confirmar su prueba (nivel M) |
| **Firefox estable** (version **sin registrar**) | **Informado el 6 dic como verificado (M): la extension v0.2.0 carga y funciona.** Instalacion temporal en perfil aparte. **Discrepancia v0.2.9:** la plantilla del 8 dic solo registra Zen y ninguna version de Firefox estable; no se sabe en cual se hizo esa comprobacion (ver 5) | Igual que Chrome |
| **Zen 1.25.1b** (build 20261204042412; instalacion temporal) | **Registrado como navegador de la plantilla del 8 dic, sin resultado por prueba (todo `no hecho`)** | No cuenta como validacion de Firefox |

## 2. Por funcion (tarea 0.4)
| Funcion / prueba | Automatico (A) | Chrome | Firefox estable | Zen |
|---|---|---|---|---|
| Manifiestos MV3 correctos y permisos exactos (`storage`, `claude.ai`) | **A** (25 pruebas de build) | R | R | P |
| `web-ext lint` del build de Firefox | **A** (0 errores, 0 avisos) | n/a | n/a | n/a |
| Carga de la extension (T01) | n/a | **M** (global) | **M** (global) | P |
| Icono abre el diagnostico (T02) | n/a | R | R | P |
| Pagina <-> background (T03), tipo de background | A (simulado) | R | R | P |
| `storage.local` y persistencia (T04) | A (simulado) | R | R (reinicio pendiente) | P |
| SHA-256 del nucleo en pagina y background (T05) | **A** (vector estandar) | R | R | P |
| Importacion de carpeta sintetica (T06), incl. carpetas ocultas | **A** (con ficheros de disco; no detecto el fallo de rutas largas) | **M ruta corta: PASS (incl. ocultas)** / **X ruta larga: FAIL** | **M ruta corta: PASS (incl. ocultas)** / **X ruta larga: FAIL (omision silenciosa)** | P |
| ZIP de prueba y hash `bd77c802...b7245` (T07) | **A** (determinista en 4 zonas horarias) | R | R | P |
| Tabla de APIs (T08), `showDirectoryPicker`, `getBrowserInfo` | A (logica) | R | R | P |
| Script de contenido en claude.ai (T09) | A (simulado, sin pestanas) | R | R (permiso?) | P |
| Cero peticiones de red del background (T10) | A (estatico, **limitado**) | R | R | P |
| La importacion no transmite archivos (T11) | A (CSP en manifiestos, sin ruta de salida, espias) | R | R | P |
| Permisos declarados = aprobados; concedidos visibles (P01) | **A** | R | R | P |

## 3. Notas
- `A` prueba la **logica** y los **artefactos generados**, no el comportamiento del navegador.
- Las diferencias esperadas entre navegadores siguen en `diferencias-navegadores.md`; ninguna celda de ese documento pasa a "observada" hasta recibir el JSON de diagnostico.
- Pendiente de confirmacion por prueba: ver `hito-0B-informe-cierre.md`, seccion 5.

## 4. Limitaciones conocidas (v0.2.2)
- **NO se declara compatible la importacion de carpetas en Windows con rutas largas.** Fallo informado en Chrome y Firefox (T06, ruta de 264 caracteres). Riesgo **R-RUTAS** critico y abierto: `riesgo-rutas-largas.md`. T06 sin cerrar. Hito 0-B sin aprobar.
- La compatibilidad de la importacion en **ruta corta** se limita a T06 con el fixture sintetico (nivel M); no se extiende a datos reales.
- La plantilla de recuento externo (Fase A) se valido solo en Windows PowerShell 5.1 build 26100.10068 (nivel M); PowerShell 7 y otros entornos: **no probado**. La capa de verificacion (ADR-0008) **no esta implementada**.
- Version exacta de Firefox: **sin registrar** (P5). Misma ruta larga en ambos navegadores: **sin confirmar** (P11).

## 5. Estado tras el cierre condicional del hito 0-B (v0.2.9, 8 dic 2026)
- **Hito 0-B: aprobado condicionalmente** (opcion B; evidencia global R). **T06 sin cerrar; R-RUTAS critico y abierto** (el usuario no aprobo su cierre). Las celdas R de la seccion 2 **siguen sin contar como verificadas**: la plantilla del 8 dic registra `no hecho` por prueba en Chrome y Firefox (Zen) y no promueve ninguna a M.
- **No se declara compatible la importacion de carpetas en Windows con ruta larga** (sin cambio; T06 con las capas activas no repetido).
- **Verificacion en Firefox estable: pendiente.** El unico Firefox registrado con version es Zen 1.25.1b en instalacion temporal.
- Decisiones: Claude Code y Cowork en el MVP por importacion manual (ADR-0010); `MAX_READ_BYTES` 5 MiB mantenido (ADR-0009; `too_large` = informacion no recuperada). Ninguna amplia la compatibilidad declarada.

## 6. Actualizacion v0.3.3 (9 dic 2026; informada por el usuario)
- **Firefox estable 162.0 (64-bit)**: version exacta ya registrada (P5). **0.5-M6 / P4 cubierto**: la sonda de solo lectura de `claude.ai` dio informe `ok` (nivel M atribuido; sin mas detalle aportado). Chrome: sonda `ok` desde v0.3.1.
- Esa afirmacion cubre **solo la sonda 0.5**. No promueve las celdas R/P de la seccion 2 ni declara compatible ninguna otra funcion en Firefox.
- **Zen 1.25.1b sigue sin validar Firefox.** La discrepancia historica (version de Firefox usada el 6 dic para T01-T11) sigue sin resolverse.
- **Importacion de carpetas con ruta larga (264 caracteres)**: T06 y R-RUTAS cerrados **segun el usuario** (`riesgo-rutas-largas.md` seccion 10). La seccion 4 de este documento es historica.
- **Exportacion local (Fase 2 basica)**: probada solo con fixtures sinteticos y navegador simulado (jsdom); **no probada en Chrome ni Firefox reales** hasta que el usuario lo informe.
- Sin sesiones `.jsonl` locales en el Windows del usuario: sin datos reales para ADR-0004 ni `MAX_READ_BYTES`.
