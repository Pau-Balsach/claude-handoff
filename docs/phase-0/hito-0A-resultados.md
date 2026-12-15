# Hito 0-A - Resultados (v0.1.0, 2026-12-06)

Alcance: tareas 0.1 (repositorio), 0.2 (fixtures sinteticos) y 0.3 (parsers de prueba).

## Criterios de aceptacion del hito y estado
| Criterio | Estado | Prueba |
|---|---|---|
| El repositorio instala, compila (tsc estricto) y pasa pruebas | Cumplido en el entorno del desarrollador (Linux, Node 22). **Pendiente de confirmar en tu Windows 11.** | `npm run check` |
| Ningun registro de entrada desaparece sin contarse | Cumplido sobre fixtures sinteticos | Invariante `entrada = mapeado + conservado + malformado` en web, code y cowork |
| La rama activa se resuelve por el grafo, no por el orden de la lista (claude.ai) | Cumplido sobre fixture sintetico | `claude-web.test.ts` |
| Grafo/lineas corruptas no rompen ni inventan | Cumplido | ciclo, hoja ausente, esquema inesperado, JSON invalido, linea malformada |
| Versiones por fichero sin sobrescritura, con hash | Cumplido sobre fixtures | `file-engine.test.ts` |
| Certeza separada (confirmed/inferred/unknown) | Cumplido en el modelo y en los parsers | evidencia por mensaje, version, rama y mutacion |
| Los parsers no mutan la entrada ni leen ficheros sensibles | Cumplido | tests de no mutacion y de `.audit-key` |

## Que se ha demostrado y que NO
**Demostrado:** que el codigo se comporta como se disena sobre datos sinteticos (88 pruebas).
**NO demostrado (y no se debe dar por cierto):**
- Que las estructuras reales coincidan con los fixtures. Proceden de documentacion de terceros (txcript, Takeout) y de
  conocimiento propio sobre los esquemas de herramientas; **nada se ha contrastado con sesiones o chats reales**.
- Que algo funcione en Chrome, Firefox o Zen. No existe aun extension; mi entorno no tiene navegadores.
- Que la API privada de claude.ai devuelva los campos que el parser espera.

## Fuente de cada suposicion (para verificar en 0.5/0.6)
| Suposicion | Origen | Certeza actual |
|---|---|---|
| `chat_messages[]`, `parent_message_uuid`, `current_leaf_message_uuid` | txcript (tercero) | Documentada por terceros, sin ver datos reales |
| Padre de la raiz = UUID nulo | Observacion de la comunidad | **Inferida**; el parser tambien acepta `null` |
| Envoltorio JSONL de Claude Code (`uuid`, `parentUuid`, `sessionId`, `cwd`...) y emparejado por `tool_use_id` | txcript (tercero) | Documentada por terceros |
| Campos de entrada de `Write`/`Edit`/`MultiEdit` (`file_path`, `content`, `old_string`, `new_string`, `replace_all`) y semantica "old_string unico salvo replace_all" | Conocimiento propio, **no verificado hoy** | Sin verificar |
| Campos de `local_<id>.json` salvo `sessionId`/`cliSessionId` | Suposicion tolerante | Sin verificar |
| `audit.jsonl` y transcript anidado cubren la misma conversacion | txcript / documentacion de Anthropic | Pendiente (ADR-0004) |

## Limitaciones conocidas del codigo (no son errores ocultos)
1. El replay solo conoce el contenido de `Write`/`create_file`/heredocs. Si un fichero ya existia antes de la sesion, las ediciones
   quedan `content_unknown`. Mitigacion prevista: usar snapshots de `file-history`, lecturas (`Read`) y el estado del disco (fase 3).
2. No se generan diffs todavia (carpeta `diffs/` en fases posteriores).
3. Subagentes y `tool-results/` se listan pero no se leen. No se usa el campo estructurado de resultado de herramientas.
4. Las mutaciones por shell son heuristicas (`rm`, `mv`, `cp`, `sed -i`, `tee`, redirecciones, `git`). Scripts que escriben ficheros (`python x.py`) no se detectan: la lista de "ficheros eliminados/modificados" sera siempre incompleta y se marca como inferida.
5. Un heredoc con delimitador sin comillas se marca `unconfirmed` (el shell puede expandir variables).
6. Rutas Windows: la clave de agrupacion ignora mayusculas. Es correcto en NTFS por defecto, pero no si el directorio es sensible a mayusculas.
7. Eventos de ramas no activas se conservan aparte y no se reproducen sobre el estado activo.
8. No hay puntuacion de version final, escaneo de secretos, generador de CONTINUAR.md ni exportador ZIP (fases 4, 5 y posteriores).

## Incidencia durante el desarrollo
Las pruebas detectaron un error propio: la expresion de heredocs usaba una referencia inversa equivocada y no reconocia `<<-EOF`.
Corregido (ver CHANGELOG).

## Nota sobre Zen
Has indicado Zen 1.25.1b como "Firefox". Zen es un navegador basado en Firefox, pero su version no es la de Firefox y puede
diferir en APIs de extensiones. Los resultados en Zen **no se declararan como compatibilidad con Firefox** sin una prueba en
Firefox estable (o sin acordar expresamente que Zen es el objetivo).

## Siguiente (no iniciado)
0.4 esqueleto MV3 (necesita tu prueba en Chrome y Zen/Firefox), 0.5 sondas, 0.6 anonimizacion/forma, 0.7 handoff, 0.8 licencias, 0.9 informe.
