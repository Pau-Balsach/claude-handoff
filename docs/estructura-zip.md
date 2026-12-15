# Estructura del ZIP exportado

Todo ZIP (chat o proyecto) se organiza en **dos carpetas**:

- `1_ENTREGA_NUEVA_CUENTA/` — lo unico que hay que llevar a la conversacion nueva. Trae un `LEEME_PRIMERO.txt` con los pasos y la lista de lo que hay (y de lo que no se pudo recuperar).
- `2_ARCHIVO_COMPLETO/` — el paquete integro. `hashes.sha256` se verifica **dentro de esta carpeta** (`sha256sum -c hashes.sha256`). Trae `QUE_ES_CADA_FICHERO.md`.

## Chat (`claude-handoff-chat-web.zip`)

| Fichero | Va a la entrega | Por que |
|---|---|---|
| `LEEME_PRIMERO.txt` | Si (solo ahi) | Pasos y lista de lo incluido / no recuperado |
| `PAQUETE_UNICO.md` | Si (copia) | Adjunto principal: prompt + estado + historial compacto + ultima version de cada archivo |
| `ACCION_INTERRUMPIDA.md` | Si (copia), solo si se detecto interrupcion | Peticiones completas y resultados de la ultima accion cortada |
| `ARCHIVOS_ACTUALES/*.txt` | Si (copia), si hay archivos reconstruidos | Ultima version completa de cada archivo (`.txt` por seguridad) |
| `ADJUNTOS_TEXTO/*` | Si (copia), si hubo adjuntos con texto | Los archivos que subiste; sin ellos el chat nuevo no los ve |
| `ADJUNTOS_ORIGINALES/*` | Si (se MUEVE), si se descargaron | Binarios originales a re-adjuntar; no estaban cubiertos por los hashes |
| `CONTINUAR.md` | No | Ya va dentro de `PAQUETE_UNICO.md` |
| `PROMPT_CONTINUACION.txt` | No | Ya va dentro de `PAQUETE_UNICO.md` (seccion A) |
| `HISTORIAL_COMPLETO.md/.txt` | No | Muy grande; solo consulta |
| `conversation/*` | No | Consulta y copia de seguridad |
| `files/versions/`, `files/INDICE_ARCHIVOS.json` | No | Todas las versiones; solo la ultima va a la entrega |
| `export-manifest.json`, `hashes.sha256` | No | Verificacion |

## Proyecto (`claude-handoff-proyecto.zip`)

- `1_ENTREGA_NUEVA_CUENTA/`: `LEEME_PRIMERO.txt`, `PROYECTO.md` (instrucciones, conocimiento y lista de chats) y `CHAT_MAS_RECIENTE/` (la entrega del chat mas reciente).
- `2_ARCHIVO_COMPLETO/`: `ESTRUCTURA.txt`, los JSON originales del proyecto y `chats/NN-titulo/` con el paquete completo de cada chat (cada uno con sus dos carpetas) e `INDICE_CHATS.md`.
