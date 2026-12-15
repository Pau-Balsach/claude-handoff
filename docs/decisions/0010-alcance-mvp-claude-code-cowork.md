# ADR-0010 Alcance del MVP: Claude Code y Cowork por importacion manual

Estado: **aceptada** (decision 14.1 = A del usuario, plantilla de cierre del 8 dic 2026; registrada en v0.2.9). **Sin cambio de codigo.**

## Decision
Claude Code **y** Cowork forman parte del MVP, mediante **importacion manual** (selector de carpeta), coherente con ADR-0005 y con los parsers ya existentes en el nucleo (hito 0-A). El conector nativo sigue siendo la fase 6 (ADR-0005, sin cambios).

## Consecuencias
- Difiere del plan del Project, que situa Cowork en V1.1 (`hito-0B-informe-cierre.md` 14.1). Por la decision 15 = B (ADR-0011) manda la numeracion y el alcance del repositorio; la diferencia queda registrada en la tabla de equivalencia.
- Las sesiones reales de Claude Code y Cowork estan en rutas profundas y ocultas: **el MVP depende de la importacion manual de carpetas, que es justo donde R-RUTAS esta critico y abierto**. R-RUTAS pasa a ser un riesgo del camino critico del MVP, no solo de una prueba.
- La fuente canonica de Cowork sigue abierta (ADR-0004) hasta la tarea 0.6.
- No cierra T06 ni R-RUTAS.
