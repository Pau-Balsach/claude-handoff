# Hito 0-B - Informe de cierre (tarea 0.4: esqueleto MV3 Chrome y Firefox)

Fecha: 2026-12-06. Version del codigo probado: **v0.2.0** (builds `chrome-mv3` y `firefox-mv3`).
Version de esta documentacion: v0.2.2 (**el codigo y los builds son identicos a v0.2.0**, comprobado con `diff -rq`). **Actualizado en v0.2.8:** seccion 17 (evidencia real de v0.2.7 en Windows, P9 satisfecho, estado vigente); las secciones 1 a 16 se conservan como registro historico.
**Actualizado en v0.2.2:** las secciones 1 a 12 reflejan v0.2.1 salvo donde se indica; el estado vigente de T06, P2 y P11, R-RUTAS y las discrepancias documentales estan en las secciones 13 a 15. **R-RUTAS: critico y abierto. T06: sin cerrar. Hito 0-B: sin aprobar.**
**Actualizado en v0.2.9:** seccion 18 (cierre condicional del hito 0-B, opcion B). Estado del hito: **APROBADO CONDICIONALMENTE** por el usuario (8 dic 2026); **T06 sin cerrar; R-RUTAS critico y abierto**. Las secciones 1 a 17 se conservan como registro historico (donde dicen "sin aprobar" o "sin decidir", ver 18). Estado de la tarea 0.5: **no iniciada**.

## 1. Estado y recomendacion
| Concepto | Estado |
|---|---|
| Implementacion de la tarea 0.4 | **Completa** |
| Criterios automaticos A1-A7 | **Cumplidos** (nivel A) |
| Pruebas manuales en Chrome y Firefox estable | **Informadas como correctas, sin detalle por prueba** (nivel R) |
| Criterio de cierre del protocolo (T01-T08, T10, T11, P01 en pass; T09 pass o limitacion documentada) | **No certificable por prueba individual todavia** |
| Hito 0-B | **Listo para revision; no lo doy por terminado hasta resolver los requisitos P1 y P2 (seccion 5)** |

**Recomendacion:** resolver P1 y P2 (unos minutos: una tabla de resultados por prueba y confirmar T06). Con eso el hito queda cerrado con evidencia (nivel M) y sin condiciones.
Si prefieres aprobarlo ahora, es posible como **cierre condicional** (opcion B, seccion 10), dejando registrado el riesgo.

> **Aclaracion (v0.2.2).** La recomendacion de resolver P1 y P2 y las opciones de cierre descritas en esta seccion corresponden al **estado documental anterior a la actualizacion v0.2.2**. El **estado vigente** es el recogido en las **secciones 13, 14 y 15**:
> - **R-RUTAS: critico y abierto.**
> - **T06: sin cerrar.**
> - **Hito 0-B: sin aprobar.**
> - **Ninguna opcion de cierre ha sido ejecutada.**

## 2. Alcance entregado (v0.2.0)
- Extension MV3 con WXT 0.21.5; un solo JavaScript, builds por navegador (Chrome: `service_worker`; Firefox: `scripts` + ID `claude-handoff@localhost`).
- Permisos: solo `storage` y `https://claude.ai/*`. CSP `connect-src 'none'`. Sin conexiones externas. No lee conversaciones ni datos reales.
- Pagina de diagnostico: permisos declarados vs concedidos, pruebas T01-T11 y P01, importacion manual local (sin leer ficheros sensibles), ZIP de prueba con hash conocido, informe JSON sin rutas ni contenido.
- Documentacion: permisos, protocolo, diferencias entre navegadores, plantilla de resultados, ADR-0006/0007.

## 3. Evidencia AUTOMATICA (desarrollador, Linux; reejecutada hoy)
| ID | Criterio | Resultado |
|---|---|---|
| A1 | `npm run check` | 9 archivos, **133 pruebas** superadas |
| A2 | Builds | Chrome y Firefox generados; identicos a los que probaste |
| A3 | Manifiestos | 25 pruebas de build superadas |
| A4 | `web-ext lint` (Firefox) | 0 errores, 0 avisos, 0 notices |
| A5 | Analisis estatico de red | Superado. **Limitado:** busqueda de texto, no garantia |
| A6 | `npm audit` | 0 vulnerabilidades (`web-ext` fijado en 10.8.0) |
| A7 | CSP y no transmision en la importacion | `connect-src 'none'` en ambos manifiestos; sin ruta de salida; sin lectura de sensibles (espias) |

Limite: es codigo ejecutado en Node/jsdom y analisis de ficheros; **no demuestra comportamiento en un navegador real**.

## 4. Evidencia MANUAL (usuario, Windows 11)
Informe del usuario (2026-12-06): en Chrome todas las pruebas realizadas aparecen como PASS; en Firefox estable todas las realizadas funcionaron correctamente;
la extension carga y funciona en ambos; el diagnostico y las comprobaciones de privacidad no mostraron problemas.

- **Verificado (M):** la extension v0.2.0 carga y funciona en Chrome y en Firefox estable.
- **Informado globalmente (R), no verificado por prueba:** T01-T11 y P01 en ambos navegadores ("las realizadas").
- **Zen:** no probado (P).
Detalle: `resultados-manuales-0.4.md` y `matriz-compatibilidad.md`.

## 5. Requisitos pendientes antes de dar el hito por terminado
| ID | Pendiente | Por que importa | Bloquea el cierre | Como se resuelve |
|---|---|---|---|---|
| **P1** | Estado **por prueba** (T01-T11, P01) en Chrome y Firefox, indicando cuales **no se hicieron** | "Las pruebas realizadas" no dice si faltan; el criterio de cierre exige T01-T08, T10, T11 y P01 | **Si** | Tabla breve por navegador o el JSON de cada pagina |
| **P2** *(actualizada v0.2.2: respondida para Chrome y Firefox en ruta corta (PASS, ocultas entregadas); en ruta larga FAIL; T06 sigue sin cerrar, ver seccion 13)* | Confirmar **T06** (importacion de la carpeta sintetica con `.audit-key` y `.claude/`) en **ambos** navegadores | Prueba si el selector entrega carpetas/ficheros **ocultos**. Las sesiones reales de Cowork y Claude Code estan en rutas ocultas: condiciona el diseno de la importacion manual del MVP | **Si** (riesgo critico) | Confirmar que dio `pass` con 9 ficheros vistos, 2 sensibles omitidos y transcript anidado |
| P3 | **T04 en Firefox**: que se observo tras recargar la extension y tras reiniciar (instalacion temporal) | Puede no ser comprobable con instalacion temporal; hay que decidir `n/a` justificado o alternativa (Developer Edition, firma unlisted) | No, pero requiere tu decision | Anotar lo observado |
| P4 | **T09 en Firefox**: si hizo falta conceder `claude.ai` a mano | Define la UX de permisos de host en Firefox para 0.5 | No | Anotar |
| P5 | Versiones exactas: Firefox estable y Chrome usado | La matriz de compatibilidad las necesita | No (documental) | Indicarlas |
| P6 | **JSON de diagnostico** de cada navegador (T07 hash, T08 APIs, `getBrowserInfo`, tipo de background, T10/T11) | Convierte las diferencias "esperadas" en "observadas" | No, muy recomendable | "Copiar al portapapeles" |
| P7 | Confirmar T10 y T11: **0 peticiones** en las pestanas de Red | Es la comprobacion manual de que no hay transmision de archivos | Forma parte de P1 | Incluir en la tabla |
| P8 | Zen (experimental) | No bloquea; no valida Firefox | No | Opcional |
| P9 *(actualizado v0.2.8: **SATISFECHO** para v0.2.7, ver seccion 17)* | `npm ci` y `npm run check:all` de v0.2.x en tu Windows | Solo se confirmo la v0.1.1 en Windows | No (el criterio de cierre usa el navegador) | Ejecutar y pegar `npm run env-report` |
| P10 | Auditoria de licencias de las dependencias nuevas (tarea 0.8) | Previsto desde el inicio | No (fase posterior) | Programada |
| **P11** *(nuevo v0.2.2)* | Confirmar que la ruta larga usada en Firefox era **exactamente la misma** que en Chrome | Sin ello la comparacion Chrome/Firefox del fallo de rutas largas no es concluyente | Forma parte de R-RUTAS | Comparar longitudes de ruta (no las rutas) |

## 6. Cumplimiento de las condiciones que fijaste para 0.4
| Condicion | Estado | Evidencia |
|---|---|---|
| No pedir permisos innecesarios | Cumplida en codigo (A) ; usuario: R | Manifiestos + `docs/permisos.md` |
| Sin conexiones externas en esta tarea | Cumplida en codigo (A, limitado) ; usuario: R | CSP, A5, T10/T11 |
| No leer conversaciones ni datos reales de Claude | Cumplida por diseno (el script de contenido solo expone `origin` y `readyState`) ; usuario: R | Codigo y A5 |
| Mostrar claramente los permisos concedidos | Implementada ; usuario: R ("diagnostico sin problemas") | Cuadro de permisos de la pagina |
| Documentar diferencias Chrome/Firefox/Zen | Documentadas como **esperadas**; observadas pendientes (P6); Zen sin probar | `diferencias-navegadores.md` |
| Mantener A1-A6 y T01-T10 sin reducirlos | Mantenidos; T04/Firefox pendiente de decision (P3) | Protocolo |
| Comprobar que la importacion no transmite archivos | A7 (automatica) cumplida; T11 en navegador: R | `builds.test.ts`, `import-flow.test.ts` |

## 7. Hallazgos del desarrollo
1. Las pruebas detectaron un fallo propio (origen `null` en URLs de extension); corregido.
2. Un lock corrupto al fijar `web-ext` en caliente rompia `web-ext lint`; regenerado con instalacion limpia.
3. `web-ext` 10.9.0 trae 3 avisos moderados de `npm audit`; se fija 10.8.0 (ADR-0006).
4. `web-ext lint` exigio declarar Firefox para Android >= 142 por `data_collection_permissions`; corregido.
5. El hash del ZIP de prueba no depende de la zona horaria.

## 8. Limitaciones conocidas
- Los analisis automaticos no sustituyen al navegador real; A5 es solo busqueda de texto.
- La instalacion en Firefox es temporal (se elimina al cerrar), lo que limita T04.
- `fetch('data:')` bajo CSP: su bloqueo solo se comprueba en tu navegador (T11).
- Ningun dato real de Claude ha intervenido en ninguna prueba.

## 9. Riesgos que se arrastran a la tarea 0.5 (no iniciada)
- Carpetas ocultas en `webkitdirectory` (P2).
- La API privada de claude.ai es inestable y no documentada; 0.5 tendra que presentar antes su alcance, criterios de aceptacion y **justificar cualquier permiso o cambio de CSP** (la CSP actual `connect-src 'none'` impediria llamadas desde paginas de la extension).
- Permiso de host en Firefox (P4).
- Lo que Zen haga diferente queda sin conocer.

## 10. Entregas y hashes (todas conservadas, ninguna sustituida)
| Version | Archivo | SHA-256 |
|---|---|---|
| 0.1.0 | `claude-handoff-v0.1.0-hito-0A.zip` | `3c5a5303d5c6deca7c37266a9291b8afb5b2df7b06e85a99ce6ab6064debdc70` |
| 0.1.1 | `claude-handoff-v0.1.1-hito-0A-cierre.zip` | `d5d18982848b45b0851cd3dadf62732f224d140645a95156264dc335d25b7e27` |
| 0.2.0 | `claude-handoff-v0.2.0-hito-0B-candidata.zip` (probada por ti) | `5ec2f530e6157d265708d2599a1b956ded776c129dee693b83eb2c13c598376b` |
| 0.2.1 | `claude-handoff-v0.2.1-hito-0B-informe-cierre.zip` (solo documentacion) | ver mensaje de entrega y `RELEASE-MANIFEST.json` |

Builds probados (hash del conjunto de ficheros, v0.2.0): chrome-mv3 `50b4135b43c6a9477772373d786f69bbdd34292deeb93f5e31c5863d060ed459`; firefox-mv3 `dde382fc01e28aa00eb7f5bfacf866c07eeb299ad71088074d248f4da6eb5220`.

## 11. Decision que te corresponde
- **Opcion A (recomendada):** envias P1 y P2 (y si puedes P3-P7). Actualizo registro y matriz, y te presento el cierre definitivo sin condiciones.
- **Opcion B:** apruebas el hito ahora con **cierre condicional**: queda registrado como "aprobado con evidencia manual global (R)", con P1-P2 como riesgo abierto que se verificara al inicio de 0.5/0.6.
- **Opcion C:** repites las pruebas que no se hicieron y reabrimos el criterio.
En cualquier caso, **no empiezo la tarea 0.5** hasta tu aprobacion expresa del hito 0-B y tu aprobacion de su alcance.

## 12. Lo que no se ha hecho
Tarea 0.5 y siguientes; auditoria de licencias; pruebas en Zen; cualquier acceso a datos reales de Claude.

## 13. Actualizacion de estado en v0.2.2 (solo documentacion)
| Concepto | Estado |
|---|---|
| Hito 0-B | **Sin aprobar** |
| T06 | **Sin cerrar**: PASS (M) en ruta corta en Chrome y Firefox; **FAIL (M)** en ruta larga (Chrome: error visible; Firefox: omision silenciosa) |
| R-RUTAS | **Critico y abierto** (`riesgo-rutas-largas.md`). Mecanismo no demostrado |
| P2 | Respondida para Chrome y Firefox **en ruta corta**; no equivale a cerrar T06 |
| P11 | **Pendiente** |
| P1, P3-P10 | Conservan su estado individual (tabla en `resultados-manuales-0.4.md`, seccion 6) |
| Fase A (recuento PowerShell 5.1) | Aprobada por el usuario; nivel M (`faseA-validacion-comando-recuento.md`) |
| ADR-0008 | Direccion tecnica aprobada; **pendiente de implementacion** |
| Tarea 0.5 / v0.2.3 | **No iniciadas** |
Las opciones de decision de la seccion 11 **no han sido ejecutadas**: ninguna da por cerrado el hito mientras R-RUTAS siga abierto sin decision expresa.

## 14. Discrepancias y restricciones documentales registradas (v0.2.2)
Se **registran, no se resuelven**. Ninguna decision tecnica aprobada cambia. No se asume que el documento mas reciente sea el correcto.

### 14.1 Alcance de Cowork y Claude Code (**RESUELTO en v0.2.9: opcion A**, ver 18.3 y ADR-0010; texto original conservado)
- El plan del proyecto (documento del Project "chats claude") situa **Cowork en V1.1** (prioridad media) y el conector local de Claude Code como "alta; puede ser beta separada".
- El repositorio ya contiene **parsers de Claude Code y de Cowork** en el nucleo (hito 0-A), el ADR-0005 define la **importacion manual como MVP** y `fixtures/synthetic/claude-cowork` es el fixture de T06.
- No se decide aqui si Cowork y/o Claude Code pertenecen al MVP, a una fase posterior o a V1.1. **Pendiente de decision del usuario.**

### 14.2 ADR-0004 (fuente canonica de Cowork) (**RESUELTO en v0.2.9: opcion A**, ver 18.3)
Sigue **abierta**. Se parsean `audit.jsonl` y el transcript anidado y se mide el solapamiento; la regla de deduplicacion se fijara con sesiones reales (tarea 0.6). No se descarta ninguna fuente.

### 14.3 Limite de lectura de 5 MiB (**RESUELTO en v0.2.9: opcion A**, ver 18.3 y ADR-0009; sin cambio de codigo)
- En `apps/extension/src/lib/folder-import.ts`, `MAX_READ_BYTES = 5 * 1024 * 1024`. Los ficheros **mayores** no se leen: se importan solo con su ruta y se listan como `too_large`.
- Esta constante **no esta registrada en ningun ADR ni documento**; no hay decision documentada sobre su valor.
- Efecto sobre la completitud: un fichero `too_large` es **informacion no recuperada por la importacion manual**, aunque se liste. Si sesiones reales superan ese tamano (**no comprobado**: solo se han usado fixtures sinteticos), la importacion seria incompleta.
- **Necesita una decision documentada** (valor, configurable o no, como se informa al usuario). **No se modifica en v0.2.2.** Relacionado con ADR-0008 (motivos de fallo de lectura).

### 14.4 CSP y futuras sondas autenticadas contra claude.ai
- La CSP `connect-src 'none'` (ADR-0007) bloquea la red desde las paginas y el background de la extension, pero **no cubre al script de contenido** (`permisos.md`).
- `permisos.md` preve la tarea 0.5 como lectura de la API privada de claude.ai **desde el contenido**, "sin permisos nuevos previstos". Entonces la comprobacion de que no hay transmision recaeria en el analisis estatico A5 (limitado) y en la observacion de red, no en la CSP.
- Pendiente: la tarea 0.5 debera presentar alcance y justificar cualquier permiso o cambio de CSP antes de implementarse (ya indicado en la seccion 9).

### 14.5 Otras discrepancias menores registradas
- `docs/phase-0/hito-0A-resultados.md` menciona snapshots de `file-history` en la **fase 3**; el plan situa los snapshots de Claude Code en su Fase 5 (ver tabla 15).
- `permisos.md` indica `nativeMessaging` en "Fase 6" y "Fase 5/6" en lugares distintos; ADR-0005, el README y `threat-model.md` dicen fase 6.
- `npm ci` y `check:all` de v0.2.x **no se han probado en Windows** (P9). *(Superado en v0.2.8: v0.2.7 se valido en Windows PowerShell 5.1, ver seccion 17.)*

## 15. Tabla de equivalencia de fases (plan del Project vs. repositorio) (**decision 15 = B en v0.2.9: manda la numeracion del repositorio; esta es la tabla de equivalencia**, ver ADR-0011)
**No se cambia la numeracion actual** de ningun documento. "Confirmada" = ambos documentos dicen lo mismo de forma explicita. "Sin resolver" = los documentos discrepan, no se pronuncian o solo coinciden por el titulo.

| Tema | Plan del Project | Repositorio (documento) | Estado |
|---|---|---|---|
| Motor de versiones / eleccion de version final | Fase 4 | "fase 4" (ADR-0003) | **Confirmada** (mismo numero y contenido) |
| Redaccion y escaneo de secretos | Fase 5 (dentro de la integracion de Claude Code); revision de secretos tambien en Fase 7 | "fase 5" (`privacy.md`, `threat-model.md`, README) | **Coincidencia parcial de numeracion; alcance no equivalente**; el plan la incluye en una fase mayor y repite pruebas en Fase 7 |
| Conector local / Native Messaging | Fase 5 | "fase 6" (ADR-0005, README, `threat-model.md`, `apis.ts`); "Fase 5/6" en `permisos.md` | **Sin resolver** (5 vs 6; ademas el propio repo es inconsistente) |
| Esquema neutral y exportacion basica | Fase 2 | Ya hecho en el hito 0-A, dentro de la "Fase 0" del repositorio | **Sin resolver** (distinto numero; el repositorio lo adelanto) |
| Parsers de Claude Code / Cowork | Fase 5 (Claude Code); Cowork V1.1 | Hito 0-A (Fase 0) | **Sin resolver** (ver 14.1) |
| Sonda de extraccion de claude.ai | Fase 1 (prototipo tecnico de extraccion) | Tarea 0.5, dentro de la Fase 0; no iniciada | **Sin resolver** |
| Herramientas, adjuntos y artefactos de Claude.ai | Fase 3 | `hito-0A-resultados.md` menciona "fase 3" para snapshots/estado del disco | **Sin resolver** (el plan pone los snapshots en la Fase 5) |
| Documento de continuidad (`CONTINUAR.md`) y reanudacion | Fase 6 | `handoff` y `export` figuran como "placeholders (fases posteriores)" sin numero | **Sin resolver** (el repositorio no da numero) |
| Auditoria de licencias | Fase 0 (licencias de repositorios de referencia) | Tarea 0.8 (licencias de las dependencias del proyecto) | **Sin resolver** (alcance distinto) |
| Anonimizacion de fixtures reales | Fase 0 (casos anonimizados) | Tarea 0.6 (`privacy.md`, ADR-0004) | **Sin resolver** |
| Numeracion "hito 0-A / 0-B" y "tareas 0.x" | No existe en el plan | Usada en todo el repositorio | **Sin resolver** (no hay documento que la defina frente al plan) |
| Robustez, privacidad y compatibilidad cruzada / Beta | Fases 7 y 8 | No mencionadas | **Sin resolver** |

**Propuesta (no aprobada):** que el usuario decida cual de los dos documentos es la fuente canonica de numeracion de fases antes de la tarea 0.5. Hasta entonces, cualquier mencion a una fase debe citar su documento.

## 16. Actualizacion de estado en v0.2.4 (8 dic 2026)
| Concepto | Estado |
|---|---|
| Hito 0-B | **Sin aprobar** |
| T06 | **Sin cerrar**: falta repetir con la ruta larga real en Chrome y Firefox con las capas activas (`R-RUTAS-PROGRESS.md` 18.3) |
| R-RUTAS | **Critico y abierto**; tres capas implementadas; pendientes P11, P5 y aprobacion expresa |
| TAREA 5 (recuento externo) | **Cerrada** (v0.2.4): automatica en Windows (`npm ci`, `check`, `test:ext` en verde) y manual en UI (nivel M, `resultados-manuales-0.4.md` 7) |
| Comando de recuento (fase A) | **NO RECUPERADO** (decision del usuario); ningun comando se ofrece como validado |
| Recuento externo en JSON publico | **No se exporta** (decision firme) |
| P9 | Parcial: `npm ci`, `check`, `test:ext` en verde; `lint:ext`, `audit`, `check:all` sin informar |
| P1, P3, P4, P5, P6, P7, P11 | Siguen abiertos (ver `resultados-manuales-0.4.md` seccion 6) |
| TAREA 6 (privacidad de salidas publicas) | Definida; 6.1 implementada en Linux, sin validar en Windows |
| Tarea 0.5 | **No iniciada** |
Las opciones de la seccion 11 siguen **sin ejecutar**. Lo que falta para aprobar el hito esta en `R-RUTAS-PROGRESS.md` 18.3.


## 17. Actualizacion de estado en v0.2.8 (8 dic 2026; solo documentacion)
Codigo, pruebas y builds **identicos a v0.2.7**. Todo lo marcado M lo informaste tu; no es una ejecucion del desarrollador.

### 17.1 Evidencia real de v0.2.7 en Windows PowerShell 5.1 (nivel M)
| Elemento | Resultado informado |
|---|---|
| Paquete | `claude-handoff-v0.2.7-6-2-D5-threat-model-aprobado.zip`, SHA-256 `CE7AF569383FC72EFCA97EA6269514819B0E992D7F43D1328849AE51FD6014CB` (coincide con el calculado sobre el fichero recibido) |
| `npm ci` y `npm audit` | 476 paquetes instalados; 0 vulnerabilidades |
| `npm run check` | `typecheck` (raiz y `apps/extension`, WXT 0.21.5) en verde; 35 archivos y 498 pruebas superadas |
| `npm run build:ext` | `chrome-mv3` 71,72 kB; `firefox-mv3` 71,91 kB |
| `npm run test:ext` | 2 archivos y 33 pruebas (`builds.test.ts`, `builds-privacy.test.ts`) |
| `npm run lint:ext` | `web-ext lint` sobre `builds/firefox-mv3`: 0 errores, 0 avisos, 0 notas |
| `node tools/mutation-6-2.mjs` | 18/18 mutaciones (M1-M18) detectadas; ficheros restaurados |
| Comprobacion manual en navegador | Hecha sobre **v0.2.5** (no v0.2.7): importacion con `"sessionIds": []`; ruta escrita en una nota libre exportada como `"[ruta omitida]"` con aviso en `notes[]`. Navegador y version no indicados |

**No informado:** salida de `npm run env-report` (version de Node, build de Windows), `npm run check:all` como comando unico, comprobacion manual de D2/D5 sobre v0.2.7 y versiones de navegador. Los tamanos de build de Windows no se han comparado con los de Linux.

### 17.2 Estado vigente
| Concepto | Estado |
|---|---|
| Hito 0-B | **Sin aprobar** |
| T06 | **Sin cerrar**: falta repetir con la ruta larga real (264 caracteres) en Chrome y Firefox con las capas de ADR-0008 activas y emitir el veredicto manual |
| R-RUTAS | **Critico y abierto**; pendientes P11, P5, la repeticion de T06 y tu aprobacion expresa. Mecanismo del fallo: **no demostrado** |
| P9 | **Satisfecho** (v0.2.7 en Windows PowerShell 5.1; ver 17.1) |
| P1 / P7 | Abiertos: falta el estado por prueba (T01-T11, P01) en Chrome y Firefox y la confirmacion explicita de 0 peticiones en T10/T11 |
| P3 / P4 | Abiertos: decision sobre T04 y T09 en Firefox |
| P5 / P11 | Abiertos: versiones exactas; misma ruta larga en Chrome y Firefox (comparar longitudes) |
| P6 | Abierto (recomendado): JSON de diagnostico por navegador |
| P8 / P10 | No bloquean: Zen opcional; licencias en la tarea 0.8 |
| Secciones 14.1-14.3, 15 y 11 | **Sin decidir**: tus opciones se recogen en `plantilla-cierre-0B.md` |
| Tarea 0.5 | **No iniciada** |

### 17.3 Decisiones cerradas D1-D5 (TAREA 6.2/6.3; detalle en `auditoria-salidas-publicas-6.2.md`)
D1 omision aproximada de rutas en notas libres solo en la copia exportada (`storage` intacto; aviso en `notes[]`). D2 `T06` antiguo de `storage` exportado con frase fija y estado de lista cerrada. D3 `Error (categoria: ...)` sin mensaje ni pila crudos. D4 higiene del repositorio (`tests/repo-hygiene.test.ts`). D5 detalles antiguos de T01-T05, T07-T11 y P01 exportados con frase fija. `threat-model.md` aprobado y vigente (alcance 0.4; sin adelantar `packages/handoff` ni `packages/export`).

### 17.4 Entregas
| Version | Archivo | SHA-256 |
|---|---|---|
| 0.2.7 | `claude-handoff-v0.2.7-6-2-D5-threat-model-aprobado.zip` (validada por ti en Windows) | `CE7AF569383FC72EFCA97EA6269514819B0E992D7F43D1328849AE51FD6014CB` |
| 0.2.8 | `claude-handoff-v0.2.8-hito-0B-doc-evidencia-v027.zip` (solo documentacion) | ver mensaje de entrega y `RELEASE-MANIFEST.json` |
Los hashes de 0.2.1-0.2.6 no figuran en este documento.

### 17.5 Lo que sigue sin hacerse
Cierre de T06, R-RUTAS y hito 0-B; tarea 0.5; validacion de v0.2.8 (no necesaria para el codigo); pruebas en Zen. Las opciones A/B/C de la seccion 11 siguen **sin ejecutar**.

## 18. Cierre condicional del hito 0-B (v0.2.9; 8 dic 2026; solo documentacion)
Codigo, pruebas, dependencias, permisos, CSP y builds **identicos a v0.2.8** (que a su vez es identico a v0.2.7 en codigo). Origen: plantilla `plantilla-cierre-0B.md` rellenada por el usuario (transcripcion en `cierre-0B-respuestas-usuario.md`). No se ha re-ejecutado nada en Windows ni en navegador para esta version.

### 18.1 Decision de cierre
| Concepto | Estado |
|---|---|
| **Hito 0-B** | **APROBADO CONDICIONALMENTE** (opcion 11 = B; aprobacion expresa del usuario: **si**). Definicion de la opcion: aprobado con evidencia manual **global (R)**, con riesgos abiertos para 0.5/0.6 |
| **T06** | **Sin cerrar** (aprobacion de cierre de T06: **no**). No se ha repetido con la ruta larga real (264 caracteres) en ningun navegador con las capas de ADR-0008 |
| **R-RUTAS** | **Critico y abierto** (aprobacion de cierre: **no**). R-RUTAS no se declara cumplido: la respuesta a la pregunta de la plantilla es `no hecho`. Mecanismo del fallo: **no demostrado** |
| Tarea 0.5 | **No iniciada**. La aprobacion del hito no aprueba su alcance (ver 18.5) |

**Que significa y que no significa esta aprobacion.** El criterio de cierre del protocolo (T01-T08, T10, T11 y P01 en PASS; T09 PASS o limitacion documentada) **sigue sin poder certificarse prueba por prueba**: la plantilla registra `no hecho` en todas. La aprobacion se apoya en el informe global del 6 dic ("las pruebas realizadas pasaron", nivel R, que **no cuenta como verificado**) y en la evidencia automatica (nivel A; v0.2.7 validada en Windows PowerShell 5.1, nivel M). No se ha promovido ningun R a M.

### 18.2 Datos de la plantilla (nivel M solo si constan; `no hecho` = sin dato)
| Dato | Chrome | Firefox |
|---|---|---|
| Version / instalacion (P5) | 158.0.8127.108 (64 bits) / estable | **Zen 1.25.1b (build 20261204042412) / temporal. No es Firefox estable** |
| T06 ruta larga real con capas activas | no hecho | no hecho |
| T01-T05, T07-T11, P01 (P1) | no hecho | no hecho |
| P7 (peticiones en Red, T10/T11) | no hecho | no hecho |
| P11 (misma longitud de ruta larga) | no se | no se |
| P6 (JSON de diagnostico) | no | no |
| P3 (T04 tras reinicio) / P4 (T09, permiso a mano) | - | no hecho / no se |

**Discrepancia registrada (no resuelta):** el 6 dic el usuario informo pruebas en "Firefox estable" sin version; la plantilla del 8 dic solo registra **Zen** como navegador de la familia Firefox y ninguna version de Firefox estable. No se sabe si las pruebas del 6 dic se hicieron en Zen o en Firefox estable. Hasta aclararlo, la afirmacion "verificado en Firefox estable" no se sostiene con version exacta (P5 abierto) y Zen no cuenta como validacion de Firefox (regla del proyecto). Chrome: el 6 dic constaba 158.0.8127.107; ahora 158.0.8127.108.

### 18.3 Decisiones registradas
| Seccion | Eleccion | Efecto |
|---|---|---|
| 14.1 | **A**: Claude Code y Cowork en el MVP por importacion manual | ADR-0010. Convierte R-RUTAS en riesgo del camino critico del MVP |
| 14.2 | **A**: ADR-0004 abierta hasta la tarea 0.6 con sesiones reales | Nota en ADR-0004; no se fija fuente provisional |
| 14.3 | **A**: mantener `MAX_READ_BYTES` = 5 MiB y documentarlo; `too_large` visible como informacion no recuperada | ADR-0009; sin cambio de codigo |
| 15 | **B**: numeracion del repositorio con tabla de equivalencia | ADR-0011; la tabla de la seccion 15 es la de equivalencia |
| 11 | **B**: cierre condicional | Esta seccion |

### 18.4 Riesgos y pendientes abiertos que se arrastran a 0.5/0.6
Se verificaran al inicio de 0.5/0.6 (ver 18.5 para la asignacion propuesta, no aprobada).
| ID | Pendiente | Estado |
|---|---|---|
| T06 | Repetir con ruta larga real (264) en Chrome y Firefox con capas activas; veredicto manual | **Abierto** |
| R-RUTAS | Condicion propuesta: ningun navegador presenta una importacion incompleta como correcta; requiere aprobacion expresa | **Critico y abierto** |
| P11 | Misma ruta larga en ambos (comparar longitudes) | Abierto (`no se`) |
| P1 | Estado por prueba T01-T11 y P01 | Abierto (todo `no hecho`) |
| P7 | 0 peticiones en Red en T10/T11 | Abierto |
| P3 / P4 | T04 tras reinicio y permiso `claude.ai` en T09 en Firefox | Abiertos |
| P5 | Version exacta de **Firefox estable** (Chrome resuelto: 158.0.8127.108) | Abierto parcial |
| Firefox estable | Verificar la extension en Firefox estable (el unico Firefox registrado es Zen en instalacion temporal) | **Abierto** |
| P6 | JSON de diagnostico por navegador (recomendado) | Abierto |
| P8 / P10 | Zen opcional / licencias (tarea 0.8) | No bloquean |
| 14.4 | Tarea 0.5: la CSP no cubre el script de contenido; justificar permisos/CSP antes de implementar | Abierto |
| Medicion | `MAX_READ_BYTES` y fuente canonica de Cowork con sesiones reales (ADR-0009, ADR-0004) | Para la tarea 0.6 |
| Alineacion | `permisos.md` "Fase 5/6" frente a "fase 6" (ADR-0011) | Pendiente |
P9 sigue **satisfecho** (v0.2.7).

### 18.5 Siguiente paso (propuesta, no aprobada)
1. **Presentar el alcance de la tarea 0.5** (sonda de extraccion de claude.ai) con criterios de aceptacion y justificacion de permisos/CSP **antes de implementar nada**; requiere tu aprobacion expresa. Es independiente de la importacion de carpetas.
2. Antes de iniciar la **tarea 0.6** (sesiones reales de Claude Code/Cowork, que viven en rutas profundas), repetir **T06 con ruta larga real** en ambos navegadores: es la puerta de R-RUTAS (con 14.1 = A, el MVP depende de esa importacion).
3. P3, P4, P7 y la version de Firefox estable conviene resolverlos antes de que 0.5 dependa del permiso de host en Firefox (P4).

### 18.6 Entregas
| Version | Archivo | SHA-256 |
|---|---|---|
| 0.2.8 | `claude-handoff-v0.2.8-hito-0B-doc-evidencia-v027.zip` (solo documentacion) | `27823717E2837094801C01DC952F58B9BB4A595A265DFF8AB6BB162EDC6B3B3C` (calculado sobre el fichero recibido) |
| 0.2.9 | `claude-handoff-v0.2.9-hito-0B-cierre-condicional.zip` (solo documentacion) | ver mensaje de entrega y `RELEASE-MANIFEST.json` |
