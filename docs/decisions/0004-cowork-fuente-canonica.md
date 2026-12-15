# ADR-0004 Cowork: fuente canonica (PENDIENTE)
Estado: abierta. Se parsean `audit.jsonl` y el transcript anidado y se mide su solapamiento (`overlap`). La regla de
deduplicacion se fijara con sesiones reales en la tarea 0.6; hasta entonces no se descarta ninguna.

**Decision v0.2.9 (14.2 = A, usuario, 8 dic 2026):** se mantiene abierta hasta la tarea 0.6 con sesiones reales; no se fija ninguna fuente provisional (ni `audit.jsonl` ni el transcript anidado). Sigue sin descartarse ninguna. Relacionada con ADR-0010 (Cowork en el MVP por importacion manual).

**Nota v0.3.3 (9 dic 2026):** sigue abierta. En el Windows del usuario no existen carpetas locales con sesiones `.jsonl` de Claude Code ni de Cowork, asi que **no hay datos reales** con los que medir el solapamiento ni fijar la fuente canonica. No se fija ninguna provisional. Detalle y opciones para desbloquear: `docs/phase-0/protocolo-0.6.md` ("Estado v0.3.3").
