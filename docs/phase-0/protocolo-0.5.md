# Protocolo manual de la tarea 0.5 (sonda de claude.ai)

**Nada de esto esta hecho.** Este documento es la guia para que el usuario ejecute las pruebas M1-M6 y registre resultados. No compartas el contenido de ningun chat:
solo el informe de la sonda (numeros y nombres de listas cerradas).

## 0. Requisitos previos
- Version 0.3.1 (o 0.3.0) compilada (`npm ci`, `npm run build:ext`) y cargada: Chrome estable (`builds/chrome-mv3`) y, para la parte Firefox, **Firefox estable con version anotada**
  (Zen no valida Firefox). Instrucciones de carga: `protocolo-0.4.md`.
- Sesion iniciada en claude.ai en el mismo navegador. **Recarga (F5) la pestana de claude.ai despues de instalar o recargar la extension** (el script de contenido solo se inyecta en cargas nuevas).
- **P4 (Firefox):** comprueba en `about:addons` > la extension > Permisos que el acceso a claude.ai esta concedido y anota el estado.
- Revisa las condiciones de uso de Anthropic sobre acceso automatizado antes de usar la sonda mas alla de pruebas propias.

## 1. Chat de prueba (crealo tu; sin datos sensibles)
Un chat NUEVO, dedicado, con contenido inocuo y conocido. Anota de antemano (verdad de referencia):
1. Al menos 3 turnos de ida y vuelta.
2. **Edita** uno de tus mensajes (crea una rama) y **regenera** una respuesta.
3. Adjunta un archivo de texto pequeno y sin importancia.
4. Pide un artefacto sencillo (por ejemplo, un texto corto).
5. Si tu plan lo permite, una herramienta (busqueda o ejecucion de codigo).
Anota: numero de mensajes visibles de cada rol, cuantas bifurcaciones hiciste, adjuntos y si hubo herramientas/artefactos.

## 2. Ejecucion (por navegador)
1. Deja **una sola** pestana `https://claude.ai/chat/...` abierta (la del chat de prueba).
2. Abre la pagina de diagnostico (clic en el icono de la extension), seccion "Sonda de claude.ai (tarea 0.5)".
3. Abre DevTools de la pagina de claude.ai > pestana Red, filtra por Fetch/XHR y limpia el registro. Pulsa "Ejecutar sonda en el chat abierto".
4. Copia el texto de la sonda (solo numeros) y, si quieres, el informe JSON (campo `probe`).

## 3. Registro de resultados (rellena; escribe `no hecho` si no lo hiciste)
| ID | Chrome | Firefox estable (version: ____) | Observaciones |
|---|---|---|---|
| 0.5-M1 resultado de la sonda (`ok` / categoria) | | | P4: ____ |
| 0.5-M2 peticiones en Red: total / a otros origenes | | | esperado: 2 / 0 |
| 0.5-M3 recuentos vs verdad de referencia | | | diferencias: |
| 0.5-M4 bloques/claves desconocidos (recuentos) | | | veredicto de esquema: |
| 0.5-M5 fallo provocado (sin chat abierto o sesion cerrada) | | | categoria vista: |
| 0.5-M6 igual en ambos navegadores | | | |

Reglas: lo no ejecutado es `no hecho`; no promovemos ningun R a M ni degradamos ninguno; las diferencias entre navegadores se anotan, no se "arreglan" ampliando permisos.

## 4. Si algo falla
- `content_unreachable`: recarga la pestana de claude.ai; en Firefox revisa el permiso (P4).
- `not_logged_in` / `not_found` / `schema_changed`: es informacion valida sobre el servicio; registrala tal cual.
- Cualquier resultado inesperado en la Red (peticiones a otros origenes) es un **fallo critico**: no sigas y reportalo.

## 5. Como leer el informe (desde v0.3.1)
- `veredicto de esquema: ok | partial (motivos: ...) | schema_changed`. `partial` siempre indica el motivo: `invariant_broken`, `path_unresolved`, `malformed_records`, `unknown_blocks` (tipo mapeado mal formado o fuera de lista), `unknown_message_keys` (claves de mensaje fuera de lista), `error_warnings`, `detached_messages`.
- `rama: bifurcaciones=B raices=R ... fuera_de_ruta=N (rama_alternativa=a posterior_a_hoja=b desconectados=c)`: `a+b+c = N`. Dos o mas raices = bifurcacion en la raiz (p. ej. primer prompt editado). `posterior_a_hoja` = mensajes que cuelgan de la hoja actual. `desconectados` = grafo incompleto (degrada a `partial`).
- `claves: nivel_superior=K(+X fuera de lista; tipos: ...) mensaje=M(+Y fuera de lista; tipos: ...; conocidas_sin_modelar=Z)`: `conocidas_sin_modelar` es informativo (se conservan en `raw`); `fuera de lista` en mensajes es la senal de deriva. Solo recuentos de claves distintas y tipos de valor; nunca nombres.
- `parser: ... bloques_sin_mapear=U(conocidos=K) claves_de_mensaje_fuera_de_lista=O`: `O` son ocurrencias (mensaje x clave).
- Registro de la primera ejecucion real: `resultados-manuales-0.5.md`.
