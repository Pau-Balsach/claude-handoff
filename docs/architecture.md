# Arquitectura (Hito 0-A)

Principio rector: **no perder informacion** y **separar siempre confirmado / inferido / desconocido / no recuperable**.

```
Fuentes ──► Adaptadores de ORIGEN ──► Esquema neutral (core) ──► file-engine ──► (fases siguientes)
 claude.ai    claude-web                Conversation (grafo)       versiones por fichero    version-engine
 Claude Code  claude-code               Message / ContentBlock     hashes, replay           secrets
 Cowork local claude-cowork             ToolEvent                  mutaciones opacas        handoff ──► Adaptador de DESTINO
                                        Evidence + Certainty                                export (ZIP)
```

- `core` no conoce ningun proveedor. Para anadir ChatGPT/Gemini se escriben adaptadores de origen y destino nuevos.
- Cada parser devuelve un `ExtractionReport` con el invariante `entrada = mapeado + conservado + malformado`:
  ningun registro desaparece sin contarse (probado en tests).
- Todo lo no modelado se conserva (`raw`, `rawEnvelope`, `preserved`).
- `DestinationDraft.requiresUserConfirmation` es el tipo literal `true`: ningun destino puede enviar sin confirmacion.
- El motor de archivos no ejecuta nada: solo reproduce texto de las llamadas registradas.

## Cowork
Una sesion local contiene `local_<id>.json`, `audit.jsonl` (cadena HMAC, no verificada) y un transcript anidado
`.claude/projects/<slug>/<cliSessionId>.jsonl` con la misma conversacion en formato Claude Code. Se parsean ambos y se
mide el solapamiento. **Decision (ADR-0004, v0.2.9):** la fuente canonica sigue abierta hasta la tarea 0.6 con sesiones reales.

## Sonda de claude.ai (tarea 0.5, v0.3.0; ajuste 0.5-bis en v0.3.1; ADR-0012)
Nota v0.3.1: el grafo de `claude-web` modela la bifurcacion en la raiz (`BranchPoint.parentId: null`) y `classifyOffPath` desglosa los mensajes fuera de ruta; el informe distingue claves modeladas / conocidas sin modelar / fuera de lista y da los motivos de `partial` (listas cerradas).
Pagina de diagnostico (orquesta, sin red) -> `tabs.sendMessage({type:'probe-run'})` -> script de contenido (`probe-run`: GET del mismo origen, lista cerrada, max. 2) -> `buildProbeShape` (parser `claude-web` + listas cerradas) -> respuesta de solo forma -> pagina (`sanitizeProbeOutcome`) -> pantalla e informe (`probe`). Sin `storage`, sin permisos ni CSP nuevos. Codigo en `apps/extension/src/lib/probe/`. Todo lo especifico de Claude web sigue aislado en `packages/adapters-source/claude-web`.

## Fase 2 (basica, v0.3.2; conectada a la UI en v0.3.3): `packages/secrets`, `packages/export` y `packages/handoff`
Modulos puros, sin DOM, red ni `storage`, y **sin conexion todavia con la extension** (no hay permiso ni UI nuevos). `@claude-handoff/export` convierte un `ParseResult` en ficheros en memoria (`HISTORIAL_COMPLETO.md/.txt`, `conversation/*.jsonl|json`, `export-manifest.json`, `hashes.sha256`); `@claude-handoff/secrets` redacta secretos en la copia exportada. Principios: nada se descarta (los mensajes fuera de la rama activa se listan aparte), lo no recuperado se declara con codigos cerrados (`notRecovered`), el manifiesto solo lleva numeros y codigos, y la salida es determinista. No incluye `CONTINUAR.md` (Fase 6), ZIP, descarga de adjuntos/artefactos ni motor de versiones.

**v0.3.3.** `packages/export` admite ficheros adicionales (entran en manifiesto y hashes; se redactan en la copia) y codigos `notRecovered` adicionales de lista cerrada; `verifyHashes` detecta ficheros no listados. `packages/handoff` genera `CONTINUAR.md` y `PROMPT_CONTINUACION.txt` solo con numeros, estados y codigos (guarda en tiempo de ejecucion: ni UUID, ni rutas, ni secretos). La extension los conecta en `apps/extension/src/lib/export-panel.ts` + una seccion de la pagina de diagnostico: importar carpeta (T06) -> "Generar paquete de exportacion" -> ZIP local por descarga de la propia pagina. **Sin permisos ni CSP nuevos** (`storage`, `https://claude.ai/*`, `connect-src 'none'`; sin `webRequest`, `nativeMessaging` ni `downloads`). Los datos exportados viven solo en memoria: ni `storage` ni el informe de diagnostico. El flujo no pasa por claude.ai: la sonda sigue devolviendo solo numeros, asi que **la exportacion de chats de claude.ai (contenido) no esta implementada**.
