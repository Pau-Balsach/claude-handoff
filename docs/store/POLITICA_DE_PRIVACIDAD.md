# Política de privacidad — Claude Handoff

**Última actualización:** 15 de diciembre de 2026
**Contacto:** paubalsoj@gmail.com · https://github.com/Pau-Balsach/claude-handoff

Claude Handoff es una extensión de navegador **independiente y no oficial**. No está afiliada a Anthropic ni respaldada por ella. "Claude" es una marca de Anthropic.

## En una frase

Todo lo que hace la extensión ocurre **en tu navegador y en tu ordenador**. No envía tus conversaciones, tus archivos ni ningún dato a nosotros ni a terceros: no tenemos servidor.

## Qué hace la extensión

Cuando pulsas un botón de la página de la extensión, esta lee desde tu sesión abierta de claude.ai la conversación o el proyecto que tienes abierto y genera en tu ordenador un archivo ZIP con ese contenido, para que puedas continuar el trabajo en otra conversación o en otra cuenta. No hace nada por sí sola: solo actúa cuando tú lo pides.

## Qué datos lee

Solo al pulsar un botón de exportación y solo de la conversación o el proyecto que tienes abierto en claude.ai:

- Los mensajes de la conversación (tuyos y de Claude), sus herramientas y resultados, y los archivos que se hayan creado.
- Los adjuntos de esa conversación (su texto extraído y, cuando claude.ai lo permite, el archivo original).
- En un proyecto: sus instrucciones, sus archivos de conocimiento y sus conversaciones.

Esa lectura son peticiones de **solo lectura (GET)** al propio claude.ai, hechas con tu sesión ya iniciada, igual que hace la propia página. La extensión **no lee ni guarda tu contraseña, tus cookies ni tus tokens de acceso**.

## Qué hace con esos datos

- Los procesa **en la memoria de tu navegador** y construye el ZIP allí.
- El ZIP se descarga a tu carpeta de descargas. **A partir de ese momento el archivo es tuyo**: la extensión no lo conserva ni lo envía a ninguna parte.
- Por defecto, la copia exportada **enmascara posibles secretos** (claves de API, tokens, contraseñas). Es una detección aproximada y no garantiza encontrarlos todos. **Revisa el ZIP antes de compartirlo**.

## Qué guarda la extensión en tu navegador

Solo contadores y resultados de diagnóstico (por ejemplo, cuántas veces arrancó, o si una comprobación salió bien) y tu preferencia de enmascarar secretos (activado o no). **No guarda el contenido de tus conversaciones ni de tus archivos.**

## Con quién comparte datos

Con nadie. No hay analítica, ni telemetría, ni publicidad, ni servidores propios, ni servicios de terceros. Las propias páginas de la extensión tienen bloqueada cualquier conexión a Internet.

## Permisos que pide y por qué

- **Acceso a `https://claude.ai/*`:** necesario para leer la conversación o el proyecto que tienes abierto. No pide acceso a ningún otro sitio web.
- **`storage`:** para guardar los contadores y resultados de diagnóstico descritos arriba.

## Tus derechos y control

Puedes borrar los datos de la extensión desinstalándola. Los ZIP exportados los gestionas tú: bórralos cuando quieras. Como no recibimos tus datos, no tenemos copias que eliminar.

## Advertencias

- El ZIP exportado puede contener información personal o confidencial que haya en tus conversaciones. Trátalo con el mismo cuidado que las propias conversaciones.
- La extensión usa interfaces internas de claude.ai que no están documentadas y pueden cambiar. Si cambian, la exportación puede dejar de funcionar o salir incompleta; en ese caso la extensión lo indica y no presenta una exportación parcial como completa.
- Comprueba que el uso que haces de la extensión cumple las condiciones de uso de Anthropic y de tu organización.

## Cambios en esta política

Si cambia lo que hace la extensión con tus datos, se actualizará esta política y su fecha antes de publicar la nueva versión.
