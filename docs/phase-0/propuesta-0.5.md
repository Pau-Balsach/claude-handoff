# Tarea 0.5 - Propuesta de alcance: sonda de extraccion de claude.ai

Estado: **APROBADA por el usuario el 8 dic 2026** (los 7 puntos en "si"/"de acuerdo"; ver seccion 6). Implementada en la version
**0.3.0** (candidata). Numeracion del repositorio (ADR-0011). **No cierra T06 ni R-RUTAS; ninguna prueba manual de 0.5 esta hecha.**

## 1. Objetivo
Una **sonda de solo lectura, de un solo chat y lanzada por el usuario** que responde a cuatro preguntas:
1. ¿Puede el script de contenido, en Chrome y en Firefox, hacer un GET del mismo origen con la sesion del navegador, **sin permisos nuevos**?
2. ¿Coincide el esquema real con el que asume `parseClaudeWebConversation` (hasta ahora solo probado con fixtures sinteticos)?
3. ¿Que contiene realmente el JSON: mensajes, ramas, `tool_use`/`tool_result`, referencias de adjuntos y artefactos?
4. ¿Como falla (sesion, 429, esquema, bloqueo) y se ve **siempre** de forma explicita?

Resultado: un informe de **forma y recuentos**, sin contenido.

## 2. Fuera de alcance
Exportar o guardar contenido; descargar adjuntos o artefactos (solo inventario de referencias); listar conversaciones, Projects o
Cowork web; peticiones que no sean GET; `webRequest`, inyeccion en el mundo MAIN o interceptar el `fetch` de la pagina; fallback DOM;
cualquier permiso o CSP nuevos; resolver T06 o R-RUTAS; nombrar claves o tipos que no esten en las listas cerradas.

## 3. Arquitectura (opcion A, aprobada)
| Opcion | Que implica | Decision |
|---|---|---|
| **A. `fetch` del mismo origen desde el script de contenido** | Ningun permiso nuevo; CSP de las paginas intacta (`connect-src 'none'`) | **Elegida** |
| B. `fetch` desde el background | Exigiria `connect-src https://claude.ai` (debilita ADR-0007) | Descartada; solo con propuesta nueva |
| C. Interceptar o inyectar en la pagina | Mas permisos, mas fragil, captura datos no pedidos | Descartada |

Coste de A: el script de contenido no esta cubierto por la CSP de la extension. La garantia de "no transmision" es **estatica y observable**:
un unico punto de llamada a `fetch` (probado en el bundle), guardia de URL de lista cerrada, y observacion manual en DevTools (0.5-M2).
Cambio controlado de A5: el antiguo "el script de contenido no contiene fetch" pasa a "exactamente una llamada en el script de contenido y ninguna fuera de el y de la sonda `data:` de diagnostico".
Matiz de S-13/S-14: `location.pathname` se lee **una vez**, solo para extraer el UUID del chat en memoria (nunca se guarda ni se publica).

## 4. Criterios de aceptacion
Automaticos (A) y manuales (M). Estado en la seccion 7.

| ID | Criterio | Nivel |
|---|---|---|
| 0.5-A1 | Manifiestos de Chrome y Firefox: permisos, host_permissions, content_scripts y CSP identicos a v0.2.9 | A |
| 0.5-A2 | `guardedGetJson` rechaza no-GET, otros origenes, rutas fuera de lista y presupuesto > 2; el bundle del contenido tiene 1 sola llamada de red; 0 peticiones al cargar | A |
| 0.5-A3 | Canarios (texto, titulo, nombres de archivo, UUID, claves dinamicas) no aparecen en pantalla, informe, `storage`, `console` ni `alert` | A |
| 0.5-A4 | Contrato con fixtures: valido, sin `chat_messages`, bloques desconocidos, ramas, grafo roto, claves nuevas; el invariante del parser se mantiene | A |
| 0.5-A5 | Cada categoria de error se muestra de forma explicita; nunca un resultado parcial como completo | A |
| 0.5-A6 | `check`, `build:ext`, `test:ext`, `lint:ext`, `npm audit` y la mutacion en verde; **sin dependencias nuevas** (solo un enlace de workspace) | A |
| 0.5-M1 | Chrome: la sonda devuelve `ok` con el chat de prueba. Firefox: `ok` o `permission_missing` explicito con P4 registrado | M |
| 0.5-M2 | Pestana Red: solo las peticiones de la lista a claude.ai; 0 a otros origenes (por navegador) | M |
| 0.5-M3 | El informe coincide con lo que se sabe del chat de prueba; diferencias documentadas | M |
| 0.5-M4 | `ExtractionReport` real: bloques y claves desconocidos (recuentos); decision sobre adaptar `claude-web` | M |
| 0.5-M5 | Demostracion de fallo (sin sesion o sin chat abierto): categoria visible, nunca silencio | M |
| 0.5-M6 | Mismo resultado en ambos navegadores o diferencias documentadas; ningun R se promueve a M | M |

**Cierre de 0.5:** A1-A6 y M1-M6 en Chrome; en Firefox estable lo mismo o una limitacion documentada. Si un endpoint es inaccesible, se informa como hecho:
no se ensanchan permisos ni CSP sin una propuesta nueva.

## 5. Camino critico antes de la tarea 0.6
| Punto | Por que bloquea 0.6 | Cuando |
|---|---|---|
| **T06 con ruta larga real (264) y las capas de ADR-0008**, en Chrome y Firefox | Con 14.1 = A el MVP depende de la importacion manual de carpetas profundas | Antes de 0.6 |
| **R-RUTAS** | Condicion de cierre propuesta: "ningun navegador presenta una importacion incompleta como correcta"; requiere aprobacion expresa | Antes de 0.6 |
| P11 (misma longitud de ruta en ambos navegadores) | Sin ella la comparacion Chrome/Firefox no concluye | Con T06 |
| **Firefox estable + P5** y discrepancia Zen vs estable | Zen no valida Firefox; hoy el unico Firefox registrado es Zen 1.25.1b temporal | **Antes de la parte Firefox de 0.5** |
| **P4** (permiso de claude.ai en Firefox) | 0.5 depende directamente de el | **Antes de la parte Firefox de 0.5** |
| P3 (T04 tras reiniciar) | Decidir `n/a` justificado o alternativa | Antes de 0.6 |
| P1, P6, P7 | Estado por prueba, JSON de diagnostico y 0 peticiones en Red (P7 se puede hacer junto a 0.5-M2) | Antes de 0.6 |
| ADR-0004 y `MAX_READ_BYTES` (ADR-0009) con sesiones reales | Es el contenido de la propia 0.6 | En 0.6 |

## 6. Decisiones del usuario (8 dic 2026)
1. Opcion A, con el cambio controlado de A5 y el matiz de S-13: **si**.
2. Lectura de datos reales solo de un chat de prueba del usuario, informe de forma, sin que Claude vea contenido: **si**.
3. Lista cerrada de 2 endpoints (organizaciones + detalle con arbol); si falla el de organizaciones se informa, sin alternativas: **si**.
4. Adjuntos y artefactos solo como inventario de referencias, sin descarga: **si**.
5. Limite de respuesta 32 MiB con `too_large` visible (provisional, sin medir): **de acuerdo**.
6. Firefox espera a P4 y a Firefox estable con version; 0.5 puede cerrarse solo en Chrome con Firefox pendiente: **de acuerdo**.
7. Version candidata `v0.3.0` conservando los ZIP anteriores, y esta propuesta en `docs/phase-0/propuesta-0.5.md`: **de acuerdo**.

## 7. Estado de implementacion (v0.3.0, candidata)
- A1-A6: **verificados por automatismos en Linux** (Node 22.23.5): ver `CHANGELOG.md` 0.3.0. **No re-ejecutados en Windows ni en navegador.**
- M1-M6: **no hechos** (nivel R en el mejor caso). Protocolo: `protocolo-0.5.md`.
- Las fuentes de los endpoints candidatos son documentacion y scripts de la comunidad, **no oficiales y no probados contra claude.ai**: la sonda es la
  primera comprobacion real. Las condiciones de uso de Anthropic sobre acceso automatizado no se han revisado.
