# Fixtures sinteticos

**Son inventados.** Reproducen estructuras descritas por documentacion publica de terceros.
Sirven para probar parsers; **no demuestran que la extraccion real funcione**.
Se regeneran con `npm run gen:fixtures` (deterministas). No contienen datos reales ni secretos
(`.audit-key` es un texto marcador, no una clave).

| Fixture | Reproduce | Fuente de la estructura | Casos que cubre |
|---|---|---|---|
| `claude-web/chat-branching.json` | Detalle de conversacion de claude.ai (`chat_messages[]`, `current_leaf_message_uuid`) | txcript `claude-chat.md` (tercero) | Regeneraciones, rama muerta, orden de servidor intercalado, bloques desconocidos, `files_v2`, campos de nivel superior no modelados |
| `claude-web/chat-files.json` | Herramientas de claude.ai (`create_file`, `str_replace`, `bash_tool`) | Takeout / glebmish (terceros) | Edicion fallida, heredoc, `rm`, llamada sin resultado |
| `claude-web/chat-broken-graph.json` | Datos corruptos | Inventado | Ciclo de padres |
| `claude-web/chat-root-edit.json` | Primer prompt editado (dos raices) con claves de mensaje reales sin modelar | Inventado a partir del informe de la sonda 0.5 (solo estructura) | Bifurcacion en la raiz, ruta activa de 4, 2 mensajes en rama alternativa, 6 claves conocidas sin modelar, adjunto en `attachments` |
| `claude-web/chat-after-leaf.json` | Hoja actual anterior al final de la fuente | Inventado | Mensajes posteriores a la hoja (no son bifurcacion) |
| `claude-web/chat-detached.json` | Padre inexistente en la respuesta | Inventado | Mensaje desconectado, `orphan_parent`, veredicto `partial` con motivo |
| `claude-code/session-basic.jsonl` | Transcript de Claude Code | txcript `claude-code.md` (tercero) | `summary`, `thinking`, `Read`, snapshot, tipo futuro, linea malformada, rebobinado, sidechain |
| `claude-code/session-edits.jsonl` | Ediciones de ficheros | Esquema de herramientas (conocimiento propio, **sin verificar con sesiones reales**) | Write/Edit/MultiEdit, error, discrepancia de replay, cadena rota, heredocs, `rm`/`mv`, rutas Windows con variantes |
| `claude-cowork/tree/` | Carpeta local de Cowork | txcript `cowork.md`, Anthropic `data-storage` (documentacion) | Registro, `audit.jsonl`, transcript anidado, subagentes, ficheros sensibles, ajeno a sesion |

Nombres de campo de los registros de Cowork distintos de `sessionId`/`cliSessionId` son suposiciones tolerantes (se leen si existen).
