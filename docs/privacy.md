# Privacidad y seguridad

1. Procesamiento local. Sin backend, sin telemetria, sin red en el nucleo.
2. No se comparten datos reales sin autorizacion explicita. `fixtures/real/` esta en `.gitignore`.
3. La anonimizacion (tarea 0.6) funcionara solo en local.
4. No se leen ficheros sensibles en Cowork (`.audit-key`, `.claude.json`, `.credentials*`, `.env*`): se listan por nombre. Test: su contenido no aparece en el resultado.
5. Los parsers no mutan la entrada (probado). La redaccion (fase 5) se aplicara solo a copias.
6. Los informes no contienen secretos. Los transcripts de Claude Code pueden contenerlos: el escaneo previo a exportar es obligatorio (fase 5).
7. Nada se ejecuta: ni comandos de logs ni contenido de artefactos.
8. (v0.2.4) Salidas publicas de la importacion de carpetas (pantalla de resultado, informe JSON, `storage`, portapapeles): solo recuentos. Los `sessionIds` de una carpeta real **no** se muestran ni se exportan (`importSummary.sessionIds` va vacio salvo para el fixture sintetico `local_s1`). El recuento externo de T06 vive solo en memoria. Cubierto por `diagnostics-privacy-canary.test.ts` y `summary-public.test.ts`. La auditoria completa de salidas publicas es la TAREA 6.2 (pendiente).
9. (v0.2.5) Auditoria completa de salidas publicas (TAREA 6.2): inventario S-01..S-19 en `docs/phase-0/auditoria-salidas-publicas-6.2.md`. Reglas: (a) los errores se publican solo por categoria de lista cerrada, nunca con mensaje ni pila (`alert`, `console`, informe); (b) las notas libres son responsabilidad del usuario y se exportan con omision aproximada de rutas; (c) del `instanceId` y del token solo sale un prefijo de 8 caracteres; (d) el informe tiene una lista cerrada de claves: un campo nuevo exige revision de privacidad; (e) las herramientas CLI no imprimen rutas absolutas; (f) (v0.2.6, D2) el `detail` de un T06 antiguo restaurado de `storage` se exporta como frase fija con el estado; (g) (v0.2.6, D4) sin ficheros residuales ni rutas de usuario en la entrega (`tests/repo-hygiene.test.ts`); (h) (v0.2.7, D5) el `detail` de T01-T05, T07-T11 y P01 restaurados de `storage` sin la marca de formato `fmt: "6.2"` se exporta como frase fija con el estado (pantalla y `storage` intactos). Cada superficie tiene su prueba de canario y se verifica por mutacion (`tools/mutation-6-2.mjs`, 18 mutaciones). Decisiones D1-D5 cerradas (auditoria, seccion 3). Modelo de amenazas aprobado y vigente: `threat-model.md` (6.3).
10. (v0.3.0, tarea 0.5) **Sonda de claude.ai**: unica lectura de datos de Claude. Solo se ejecuta al pulsar su boton, hasta 2 GET de lista cerrada al propio claude.ai desde el script de contenido, solo en memoria; sale unicamente un informe de numeros y nombres de listas cerradas (sin titulos, texto, UUID, nombres de archivo ni mensajes de error). No se guarda en `storage`. Usala solo con un chat de prueba propio. Ver ADR-0012 y `threat-model.md`.

## Adenda v0.3.2
`packages/export` y `packages/secrets` (Fase 2 basica) no estan conectados a la extension: la extension sigue sin descargar, exportar ni persistir contenido. Cuando se conecten, el manifiesto de exportacion contiene solo numeros y codigos, y los secretos detectados se redactan en la copia exportada por defecto (no garantiza encontrarlos todos).

## Adenda v0.3.3
- **Primera salida de contenido, solo bajo peticion.** La pagina de diagnostico tiene ahora un boton "Generar paquete de exportacion" que construye en tu equipo un ZIP con el contenido de las sesiones importadas (T06) y lo descarga. Es el producto, no un informe: el ZIP **si** lleva contenido; guardalo y compartelo con cuidado. No se envia a ningun sitio (CSP `connect-src 'none'`, sin permisos nuevos).
- Redaccion de secretos **activada por defecto** en la copia (casilla visible; si la desmarcas, queda declarado en el manifiesto). Heuristica, no exhaustiva: revisa antes de compartir. Los originales no se modifican.
- Lo que muestra la pagina y lo que entra en el informe de diagnostico sigue siendo solo numeros y codigos. El contenido exportado no se guarda en `storage` ni se copia al informe (prueba DOM con canarios).
- `CONTINUAR.md` y el prompt de continuacion **no llevan contenido, titulos, nombres, rutas, UUID ni secretos** (guarda en tiempo de ejecucion + canarios), pero el ZIP que los acompana si lleva contenido.
- Los archivos de las sesiones no se exportan (solo inventario) y los ficheros con nombre sensible no se leen; ambos se declaran con codigos cerrados.

## Exportacion del chat abierto (Fase 3)
El boton "Exportar chat abierto de claude.ai" de `diagnostics.html` es la unica via por la que el script de contenido devuelve la conversacion completa. Solo actua al pulsarlo, hace como maximo 2 GET de lista cerrada (los mismos de la sonda), envia el JSON unicamente a la pagina de diagnostico de esta extension (runtime messaging), no lo guarda, no lo envia a ningun servidor y genera el ZIP en local. Secretos redactados por defecto. Sin permisos nuevos.

## Adenda v0.3.12 (exportacion de proyectos y paquete de continuidad con contenido)
- `CONTINUAR.md` **ya lleva contenido** (seccion 2b: primer y ultimos mensajes del usuario, ultima respuesta de Claude, nombres de archivo y ultimos comandos, con secretos redactados si la casilla esta activa) y `PAQUETE_UNICO.md` lleva ademas historial compacto y la version actual de los archivos. Esto sustituye a la afirmacion de la adenda v0.3.3 de que no llevan contenido. Con indicios de interrupcion se anade `ACCION_INTERRUMPIDA.md` (peticiones y resultados completos de la ultima accion).
- **Exportar proyecto abierto**: ademas de organizaciones, lee (solo GET, lista cerrada) detalle, docs, ficheros y chats del proyecto y el detalle de cada chat (maximo 25) y los originales de sus adjuntos (tope de bytes y de numero de descargas). Solo al pulsar el boton, en memoria, sin red hacia otros sitios.
- El contenido exportado sigue sin guardarse en `storage` ni salir del navegador. Politica publica: `docs/store/POLITICA_DE_PRIVACIDAD.md`.

## Adenda v0.3.13 (popup)
El popup no hace red propia ni guarda contenido. Guarda solo la preferencia `popupRedact` (booleano) en `storage.local`. Los errores se muestran con mensajes por codigo cerrado, nunca con contenido de la conversacion.
