# Seguridad

## Cómo reportar una vulnerabilidad

**No abras una issue pública** si el problema permite acceder a datos de otras personas o saltarse el enmascarado de secretos. Usa *Security → Report a vulnerability* en la página del repositorio de GitHub, o escribe a paubalsoj@gmail.com.

Incluye: versión de la extensión, navegador, pasos para reproducirlo y qué impacto tiene. **No adjuntes conversaciones reales ni claves.**

## Qué consideramos vulnerabilidad

- Que la extensión envíe datos fuera del navegador.
- Que lea sitios distintos de claude.ai o actúe sin que el usuario pulse un botón.
- Que ejecute contenido de una conversación exportada.
- Fallos en el enmascarado de secretos que dejen pasar claves de formatos habituales.

## Qué NO está garantizado

El enmascarado de secretos es heurístico y no encuentra todos los casos posibles. Revisa siempre el ZIP antes de compartirlo.
