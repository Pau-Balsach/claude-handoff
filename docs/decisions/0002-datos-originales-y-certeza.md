# ADR-0002 Conservar originales y separar certeza
Estado: aceptada (decision 8). Todo mensaje guarda su `raw`; lo no modelado va a `rawEnvelope`/`preserved`; toda
inferencia lleva `Evidence`. Invariante de conteo en cada parser, probado.
