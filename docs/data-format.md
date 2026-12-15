# Formato de datos (borrador 0.1.0)

## Certeza (`Evidence.certainty`)
| Valor | Significado | Ejemplo |
|---|---|---|
| confirmed | La fuente lo dice directamente | Contenido literal de un `Write` con resultado OK |
| inferred | Deduccion nuestra | Rama activa de Claude Code; ruta relativa resuelta con cwd; borrado deducido de `rm` |
| unknown | La fuente no lo dice | Contenido tras una edicion sobre base desconocida |
| unrecoverable | Existio y no se puede recuperar | (reservado; se usara al contrastar con disco/sandbox) |

## Estados de una version de fichero (`FileVersion.state`)
`complete` · `unconfirmed` (sin resultado, o Bash con error / heredoc sin comillas) · `content_unknown` ·
`replay_failed` (la herramienta dijo OK pero el replay discrepa) · `tool_error` (no se aplico; se conserva el intento).
`applied` indica si cambio el estado del fichero. **Ninguna version se elimina ni se sobrescribe.**

## Layout del ZIP de exportacion (aprobado; se implementa en fases posteriores)
```
CONTINUAR.md  conversation.md  conversation.json({original,normalized})  files/  versions/  logs/  diffs/
manifest.json (indice, hashes, relaciones, estado)   security/ (informe de secretos y redacciones; anadido)
```

## Paquete implementado en v0.3.3 (Fase 2 basica; el layout aprobado de arriba sigue siendo el objetivo)
Descarga unica `claude-handoff-exportacion.zip` (determinista, hora DOS fija) generada en local desde la carpeta importada (T06):
```
claude-handoff-exportacion/
  INDICE.json                       solo numeros y codigos cerrados (sesiones, no leidos, redaccion, notRecovered)
  sesion-01/ sesion-02/ ...         una carpeta por sesion CON transcript (orden por id de sesion; el id no aparece en ningun nombre)
    CONTINUAR.md                    estado, no recuperado, no determinado (sin contenido)
    PROMPT_CONTINUACION.txt         prompt para pegar en la cuenta nueva (sin contenido)
    HISTORIAL_COMPLETO.md / .txt
    conversation/{messages.jsonl, branches.json, tool-events.jsonl, source-original.json}
    export-manifest.json            recuentos, hash de cada fichero (incluidos los adicionales), notRecovered
    files/versions/NNN-nombre/vNNN-hash8.txt   cada version reconstruida con contenido (una por operacion, nunca sobrescrita); files/INDICE_ARCHIVOS.json lista TODAS las operaciones; files/final/ solo con senal explicita
    files/uploads/NNN-nombre.txt   texto extraido por Claude de cada adjunto (`extracted_content`), redactado; NO es el original. Recuento: counts.uploadsExtractedText
    hashes.sha256                   verificable con verifyHashes (detecta alterados, ausentes y NO LISTADOS)
```
Lista cerrada `notRecovered` (`@claude-handoff/export`, `NOT_RECOVERED_CODES`): `attachments_not_downloaded`, `tool_calls_without_result`, `active_path_unresolved`, `blocks_kept_raw_only`, `records_preserved_unmapped`, `records_malformed`, `messages_without_timestamp`, y los declarados por quien llama: `session_files_not_exported`, `side_files_unread`, `files_skipped_sensitive`, `files_too_large`, `files_read_error`, `sessions_without_transcript`. Un codigo fuera de la lista se rechaza (`ExportError`). Todavia **no** hay `files/`, `versions/`, `diffs/` ni motor de versiones.
