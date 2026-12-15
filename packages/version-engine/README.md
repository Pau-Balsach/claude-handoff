# version-engine (Fase 4, primer corte)

Puntua las versiones de cada fichero (salida de `file-engine`) y propone **version actual** y **version final**
con evidencias explicables. Nunca elimina ni reordena versiones (ADR-0003).

- `recommendedCurrent`: ultima operacion aplicada. Si su contenido no se pudo reconstruir (`content_unknown`,
  `replay_failed`) o no tiene resultado (`unconfirmed`), el estado es `ambiguous` y se ofrece la ultima version completa como alternativa.
- `recommendedFinal`: solo si hay una senal explicita (`claudeMarkedFinal` o `userAccepted`) sobre una version
  completa. Ser la mas reciente, haber sido usada despues o validada **no basta** por si solo: sin senal explicita
  el resultado es `undetermined`. Si tras la version marcada hubo mas operaciones aplicadas, es `ambiguous`.
- `possibleDeletions` (heuristica de shell) fuerza `requiresReview` y confianza `low`.
- Las senales (`VersionSignals`) las aporta quien lea el contenido de la conversacion; este paquete NO las infiere del texto.

Limites: no compara contenido entre ficheros distintos ni agrupa por similitud (pendiente); no esta conectado a la UI ni a `CONTINUAR.md`.
