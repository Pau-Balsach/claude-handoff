# Ficha de tienda y declaración de permisos (Chrome Web Store y Firefox AMO)

> Textos listos para copiar. Ya están rellenados el correo y el repositorio; lo único pendiente es la fecha y los enlaces de las fichas, que se completan al publicar. Todo lo afirmado aquí está comprobado en el código y en `docs/permisos.md`.

> **Guía completa paso a paso: `docs/PUBLICAR.md`.** Zen usa la tienda de Firefox: publicar en Firefox cubre Zen.

## Antes de enviar (acciones tuyas)

1. ~~Cambiar el nombre~~ **Hecho (v0.3.12):** el manifiesto dice ahora "Claude Handoff" y la descripcion corta de la tienda.
2. ~~Identificador estable de Firefox~~ **Hecho (v0.3.12):** `el identificador de apps/extension/wxt.config.ts`. **No cambiarlo nunca tras publicar** (AMO lo usa para las actualizaciones). Si prefieres uno con tu dominio real, cambialo ANTES de la primera publicacion en `apps/extension/wxt.config.ts` y en `apps/extension/test/build/builds.test.ts`.
3. **Publicar la política de privacidad** en una URL pública (p. ej. la página del repositorio) y ponerla en el formulario de cada tienda.
4. **Cuenta de desarrollador** de cada tienda (Chrome Web Store: pago único; Firefox AMO: gratuita) para firmar y publicar.

## Descripción corta (máx. 132 caracteres)

**ES:** Exporta la conversación o el proyecto de claude.ai abierto a un ZIP local para continuar el trabajo en otra cuenta.
**EN:** Export the open claude.ai conversation or project to a local ZIP so you can continue the work in another account.

## Descripción larga

**ES**

Claude Handoff te ayuda cuando una conversación de claude.ai se queda sin contexto o sin uso y necesitas seguir en otra cuenta, sin perder el trabajo.

Con un clic exporta, a un ZIP en tu ordenador:
- La conversación completa (rama activa y ramas alternativas), con las herramientas usadas y sus resultados.
- Los archivos y artefactos creados, con todas sus versiones.
- Los adjuntos (texto extraído y, cuando es posible, el original).
- En un proyecto: sus instrucciones, archivos de conocimiento y todas sus conversaciones.
- Un único fichero (PAQUETE_UNICO.md) listo para adjuntar en una conversación nueva, con el estado del trabajo y lo que quedó pendiente. Si la conversación se cortó a mitad de una acción, incluye las peticiones y resultados de esa última acción.

Privacidad: todo se procesa en tu navegador. No hay servidores, ni analítica, ni telemetría. Las posibles claves y tokens se enmascaran en la copia exportada (detección aproximada: revisa el ZIP antes de compartirlo).

Importante: extensión independiente y no oficial, no afiliada a Anthropic. Usa interfaces internas de claude.ai no documentadas; si cambian, la exportación puede dejar de funcionar y la extensión lo indicará en lugar de presentar un resultado parcial como completo.

**EN**

Claude Handoff helps when a claude.ai conversation runs out of context or usage and you need to continue in another account without losing your work.

In one click it exports to a ZIP on your computer:
- The full conversation (active branch and alternative branches), with the tools used and their results.
- Files and artifacts created, with all their versions.
- Attachments (extracted text and, when possible, the original file).
- For a project: its instructions, knowledge files and all its conversations.
- A single file (PAQUETE_UNICO.md) ready to attach to a new conversation, with the state of the work and what was left pending. If the conversation was cut off mid-action, it includes the requests and results of that last action.

Privacy: everything is processed in your browser. No servers, no analytics, no telemetry. Likely keys and tokens are masked in the exported copy (heuristic: review the ZIP before sharing).

Important: independent, unofficial extension, not affiliated with Anthropic. It uses undocumented internal claude.ai interfaces; if they change, the export may stop working and the extension will say so instead of presenting a partial result as complete.

## Propósito único (Chrome: "Single purpose")

**ES:** Exportar la conversación o el proyecto de claude.ai que el usuario tiene abierto a un archivo local, para continuar el trabajo en otra conversación.
**EN:** Export the claude.ai conversation or project the user has open to a local file, to continue the work in another conversation.

## Justificación de permisos

| Permiso | Justificación (ES) | Justification (EN) |
|---|---|---|
| Host `https://claude.ai/*` | Necesario para leer, solo al pulsar un botón de exportación, la conversación o el proyecto abierto (peticiones GET de solo lectura al propio claude.ai desde la página, con la sesión del usuario). No se accede a ningún otro sitio. | Required to read, only when an export button is clicked, the open conversation or project (read-only GET requests to claude.ai itself from the page, using the user's session). No other site is accessed. |
| `storage` | Guarda contadores, resultados de diagnóstico y la preferencia de enmascarar secretos. No guarda contenido de conversaciones ni de archivos. | Stores counters, diagnostic results and the secret-masking preference. It does not store conversation or file content. |

**Permisos que NO se piden:** `tabs`, `downloads`, `scripting`, `activeTab`, `cookies`, `webRequest`, `<all_urls>`, otros hosts, permisos opcionales. La descarga se hace con un enlace `download` de la propia página.

## Código remoto

**No se ejecuta código remoto.** Todo el código va empaquetado en la extensión. La política de seguridad de contenido de las páginas de la extensión es `script-src 'self'; object-src 'self'; connect-src 'none'`.

## Declaración de uso de datos

**Chrome Web Store → Privacy practices.** Datos que la extensión *maneja* (siempre en local, sin enviarlos): "Contenido del sitio web" (conversaciones de claude.ai) y, en su caso, "Contenido personal". Marcar las tres declaraciones de cumplimiento:
- No vendo ni transfiero datos a terceros fuera de los casos de uso aprobados.
- No uso ni transfiero datos para fines ajenos al propósito único.
- No uso ni transfiero datos para determinar solvencia ni para préstamos.

**Firefox AMO.** El manifiesto declara `data_collection_permissions: { required: ["none"] }`: la extensión **no recopila ni transmite datos** fuera del navegador. En el formulario, indicar que no se recopilan datos.

## Notas para el revisor (campo "notes to reviewer")

**EN:** The extension has no backend. The only network requests are read-only GETs to `https://claude.ai` made from the content script, only when the user clicks an export button on the extension's own page, using a closed allow-list of URL shapes (organizations, conversation detail, file content, project detail/docs/files/conversations). Extension pages have `connect-src 'none'`. To test: sign in to claude.ai, open a conversation, click the toolbar icon, then "Export open chat". A ZIP is downloaded. Source is available at https://github.com/Pau-Balsach/claude-handoff; build with `npm install && npm run build:ext`.
