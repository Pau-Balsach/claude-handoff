# Claude Handoff

**Continúa tu trabajo de claude.ai en otra cuenta cuando una conversación se queda sin contexto o sin uso.**

Extensión para Firefox y Zen (también instalable a mano en Chrome, Edge y Brave) que exporta la conversación (o el proyecto) que tienes abierto en claude.ai a un ZIP en tu ordenador, organizado para que puedas llevar lo imprescindible a un chat nuevo y seguir donde lo dejaste.

> **Extensión independiente y no oficial.** No está afiliada a Anthropic ni respaldada por ella. "Claude" es una marca de Anthropic.

*English summary: Claude Handoff exports the claude.ai conversation or project you have open into a local ZIP (history, tool calls, files and their versions, attachments) plus a ready-to-attach package so you can continue the work in another account. Everything runs in your browser; nothing is sent anywhere. See [Install](#instalar), [Privacy](docs/store/PRIVACY_POLICY.md) and [Build from source](#compilar-desde-el-código-fuente).*

## Qué hace

Con un clic en el icono de la extensión:

- **Extraer chat:** guarda la conversación abierta (rama activa y alternativas), las herramientas usadas con sus resultados, los archivos que Claude creó con **todas sus versiones**, y los adjuntos (texto y, cuando claude.ai lo permite, el original).
- **Extraer proyecto:** guarda las instrucciones, los archivos de conocimiento y todos los chats del proyecto.
- **Ejecutar tests automáticos / Menú:** comprobaciones de la propia extensión y el panel completo.

El ZIP sale en **dos carpetas**:

| Carpeta | Para qué |
|---|---|
| `1_ENTREGA_NUEVA_CUENTA/` | Lo único que llevas al chat nuevo: `PAQUETE_UNICO.md` (estado + historial compacto + última versión de los archivos), `ACCION_INTERRUMPIDA.md` si la conversación se cortó a mitad de una acción, tus archivos y un `LEEME_PRIMERO.txt` con los pasos. |
| `2_ARCHIVO_COMPLETO/` | Copia íntegra y verificable (`sha256sum -c hashes.sha256`). No hace falta subirla. |

Más detalle en [docs/estructura-zip.md](docs/estructura-zip.md).

## Instalar

| Navegador | Cómo |
|---|---|
| **Firefox y Zen** | Desde la ficha en [addons.mozilla.org](https://addons.mozilla.org) (Zen usa la misma tienda que Firefox). **Enlace directo: https://addons.mozilla.org/addon/claude-handoff/** |
| **Chrome, Edge, Brave y otros Chromium** | No están en una tienda. Descarga el ZIP de Chrome de la última [Release](../../releases), descomprímelo, abre `chrome://extensions`, activa el *Modo desarrollador* y pulsa *Cargar descomprimida*. |
| **Desde este repositorio** | Descarga el ZIP de la última [Release](../../releases). Firefox/Zen: `about:debugging#/runtime/this-firefox` → *Cargar complemento temporal* → `manifest.json`. Chrome: `chrome://extensions` → *Modo desarrollador* → *Cargar descomprimida*. |

## Privacidad

Todo se procesa **en tu navegador**. No hay servidores, ni analítica, ni telemetría; las páginas de la extensión tienen bloqueada cualquier conexión a Internet. Solo lee claude.ai, solo al pulsar un botón, con peticiones de solo lectura y con tu sesión ya abierta. No guarda contraseñas ni tokens. Por defecto enmascara posibles claves y secretos en la copia exportada (detección aproximada: **revisa el ZIP antes de compartirlo**).

- [Política de privacidad (ES)](docs/store/POLITICA_DE_PRIVACIDAD.md) · [Privacy policy (EN)](docs/store/PRIVACY_POLICY.md)
- [Permisos y por qué](docs/permisos.md)

## Límites que debes conocer

- Usa **interfaces internas de claude.ai que no están documentadas** y pueden cambiar. Si cambian, la exportación puede fallar o salir incompleta; la extensión lo indica en lugar de presentar un resultado parcial como completo.
- No todo se puede recuperar: por ejemplo, los adjuntos sin texto extraído ni descarga (PDF, ZIP…) hay que volver a subirlos a mano. El `LEEME_PRIMERO.txt` lo lista.
- Los archivos que Claude modificó con comandos opacos (`sed`, `mv`…) se reconstruyen de forma aproximada.
- Comprueba que tu uso cumple las condiciones de uso de Anthropic y de tu organización.

## Compilar desde el código fuente

Requisitos: **Node.js 22.12 o superior** y npm (probado en Linux y Windows 11).

```bash
npm ci                 # instala las versiones exactas del lockfile
npm run build:ext      # compila: apps/extension/builds/chrome-mv3 y firefox-mv3
npm run check          # comprobación de tipos + pruebas
npm run zip:firefox    # ZIP de la extension + ZIP de fuentes (apps/extension/builds/)
npm run zip:chrome     # ZIP para Chrome y otros Chromium
```

La compilación es **reproducible**: el ZIP de fuentes genera exactamente los mismos ficheros que el ZIP de la extensión (lo exige Firefox AMO). Detalle en [docs/REVISION_AMO.md](docs/REVISION_AMO.md).

## Estructura

```
apps/extension/            la extensión (WXT, Manifest V3): popup, página de diagnóstico, script de contenido
packages/adapters-source/  lectores de claude.ai (y de sesiones locales de Claude Code/Cowork)
packages/file-engine/      reconstruye archivos y versiones a partir de las herramientas
packages/export/ handoff/  paquete de exportación, CONTINUAR.md, PAQUETE_UNICO.md
packages/secrets/          enmascarado de claves y secretos
docs/                      decisiones, privacidad, permisos, modelo de datos
```

## Contribuir y reportar problemas

Abre una *issue* con la plantilla. **No pegues conversaciones privadas ni claves**: describe qué pasó y pega solo el texto de error que muestra la extensión. Para vulnerabilidades, mira [SECURITY.md](SECURITY.md).

## Licencia

[MIT](LICENSE).