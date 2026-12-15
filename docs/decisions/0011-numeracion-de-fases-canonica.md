# ADR-0011 Fuente canonica de la numeracion de fases

Estado: **aceptada** (decision 15 = B del usuario, plantilla de cierre del 8 dic 2026; registrada en v0.2.9). **Sin cambio de codigo.**

## Decision
La numeracion canonica es la **del repositorio** (hitos 0-A/0-B, tareas 0.x y las fases que citan los ADR), con una **tabla de equivalencia** frente al plan del Project. La tabla es la de `hito-0B-informe-cierre.md` seccion 15, que se conserva como tabla de equivalencia.

## Reglas
- Una mencion de fase en el repositorio se interpreta con la numeracion del repositorio. El plan del Project queda como referencia historica y de alcance, no como numeracion vigente.
- Donde el repositorio no da un numero (por ejemplo `handoff`/`export` o robustez/beta), la fila de la tabla sigue marcada **sin resolver**: no se inventa una equivalencia. Se completara al planificar cada fase.
- Inconsistencia interna conocida que **queda por alinear** (no se modifica en v0.2.9): `docs/permisos.md` dice "Fase 6" para `nativeMessaging` en un sitio y "Fase 5/6" en otro; ADR-0005, README y `threat-model.md` dicen fase 6.
- Es independiente de ADR-0010: el alcance del MVP se decide alli.
