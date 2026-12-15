# ADR-0012 Sonda de lectura de claude.ai desde el script de contenido (tarea 0.5)

Estado: **aceptada** (aprobada por el usuario el 8 dic 2026; implementada en v0.3.0 candidata; **sin verificacion manual**).

## Contexto
El adaptador `claude-web` solo se ha probado con fixtures sinteticos. Hay que comprobar el esquema real sin ampliar permisos ni debilitar la CSP (ADR-0007).

## Decision
- `fetch` del **mismo origen** desde el script de contenido, solo bajo peticion de la pagina de diagnostico, en el marco principal; la pagina nunca hace red.
- Lista cerrada de 2 URL (`/api/organizations` y el detalle de conversacion con `tree=True&rendering_mode=messages&render_all_tools=true`), solo GET, sin redirecciones, maximo 2 peticiones, 15 s, 32 MiB (provisional).
- El script de contenido devuelve solo un informe de forma; la pagina lo **reconstruye** desde listas cerradas (`sanitizeProbeOutcome`) y no lo guarda en `storage`.
- Errores solo por categoria cerrada (13), nunca mensaje ni pila.

## Alternativas descartadas
`fetch` desde el background (exige cambiar la CSP); interceptar o inyectar en la pagina (`webRequest`/`scripting`); usar el ZIP oficial (no incluye adjuntos originales).

## Consecuencias
- Sin permisos nuevos ni cambios de CSP; el script de contenido deja de ser "sin red": A5 se sustituye por "exactamente una llamada de red, con guardia".
- Limitacion conocida: las claves/tipos que no estan en las listas cerradas solo se cuentan (`other`), no se nombran. Si M4 muestra que hace falta conocer nombres nuevos, se propondra aparte (opt-in).
- Los endpoints son de documentacion comunitaria, no oficial: pueden cambiar sin aviso; la sonda detecta y muestra el fallo.
- No cierra T06 ni R-RUTAS. Firefox depende de P4 y de Firefox estable (pendientes).

## Actualizacion v0.3.1 (0.5-bis, tras la primera ejecucion real en Chrome)
Sin cambios en la decision, la lista de URL, los permisos ni la CSP. Se corrigen incoherencias del informe (ver `docs/phase-0/resultados-manuales-0.5.md`):
- La bifurcacion en la raiz (varios mensajes sin padre real) es un `BranchPoint` con `parentId: null`; los mensajes fuera de ruta se desglosan por estructura en `rama_alternativa` / `posterior_a_hoja` / `desconectados`.
- Las claves se clasifican en *modeladas*, *conocidas sin modelar* (conservadas en `raw`, no degradan) y *fuera de lista* (deriva; degradan solo las de mensaje). Los recuentos son de claves distintas.
- La limitacion "solo se cuentan, no se nombran" se **mantiene**: para las claves fuera de lista se publica ademas su TIPO de valor (lista cerrada de 6) y, si el veredicto es `partial`, los motivos (lista cerrada de 7). No se publica ningun nombre, valor ni huella. Nombrarlas seguiria siendo una decision aparte y opt-in.

> Enmienda (v0.3.8, ADR-0013): las claves fuera de lista de las referencias de archivo se publican por nombre solo si cumplen un filtro estricto. El resto de la regla de este ADR se mantiene.
