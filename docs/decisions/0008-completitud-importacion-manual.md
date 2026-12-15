# ADR-0008 Completitud de la importacion manual: prevencion, recuento externo y estados explicitos

Estado: **direccion tecnica aprobada por el usuario.** *(Actualizado en v0.2.8: las tres capas estan implementadas desde v0.2.3-v0.2.4; ver "Actualizacion v0.2.8" al final. El texto original de v0.2.2 se conserva, con las frases superadas marcadas.)* La aprobacion original era de direccion y no autorizaba implementar.
Origen: riesgo critico R-RUTAS (`docs/phase-0/riesgo-rutas-largas.md`). Relacionada con ADR-0005 (importacion manual en el MVP), que no se modifica.

## Contexto
La importacion manual por selector de carpeta (`webkitdirectory`) puede no leer algunos ficheros en Windows con rutas largas: Chrome da un error visible y Firefox omite el fichero sin avisar (T06). El mecanismo interno no esta demostrado. El proyecto no puede presentar como completa una importacion que quiza no lo es.

## Decision (tres capas)

### Capa 1 - Prevencion
Estimar la longitud de ruta de los ficheros y avisar cuando pueda haber riesgo.
- Umbral preventivo **provisional: 240 caracteres**.
- No es un limite universal ni garantiza compatibilidad: se muestra solo como advertencia preventiva.
- Se recomienda trabajar desde una ruta corta (por ejemplo `C:\ch`).

### Capa 2 - Recuento externo
Ofrecer un comando PowerShell copiable que cuente los ficheros de la carpeta (ocultos incluidos). El usuario introduce el recuento y la extension lo compara con los ficheros detectados.
- El comando debe manejar rutas largas con el prefijo `\\?\` y explicar como copiar la ruta desde el Explorador.
- Debe informar de un numero de **errores**. Con errores, el resultado es `unverified`; nunca `count_matches` ni `count_mismatch`.
- Plantilla validada (Fase A) en Windows PowerShell 5.1 build 26100.10068: `archivos: 9 errores: 0` (ver `faseA-validacion-comando-recuento.md`). No demuestra compatibilidad con PowerShell 7 ni otros entornos. **Aclaracion v0.2.8:** el texto literal del comando de la fase A esta registrado como **NO RECUPERADO** (decision del usuario, v0.2.4); no se ofrece ningun comando como validado.

### Capa 3 - Estados explicitos
| Estado | Significado |
|---|---|
| `unverified` | No se ha podido verificar el recuento |
| `count_matches` | El numero externo coincide con el detectado por la extension |
| `count_mismatch` | Los numeros no coinciden |

**`count_matches` solo demuestra que los recuentos coinciden.** No demuestra que todos los ficheros se hayan leido correctamente ni que la importacion este completa.

## Reglas complementarias aprobadas
- Mostrar los motivos de los fallos de lectura (`too_large`, `read_error`, y nombres de error como `NotFoundError`).
- Anadir el campo de errores del comando.
- Guardar **longitudes** de ruta, no la ruta personal.
- Separar el **resultado automatico** de la prueba del **veredicto manual**: un PASS manual nunca oculta un FAIL automatico.
- Datos del informe minimos: sin rutas personales ni contenido de ficheros.

## Consecuencias
- ~~Ninguna funcion de esta ADR existe aun en el codigo ni en los builds (v0.2.2 es solo documentacion).~~ **Superado en v0.2.3-v0.2.4** (ver Actualizacion v0.2.8).
- No cierra R-RUTAS ni T06. Esas decisiones requieren pruebas nuevas y aprobacion expresa.
- ~~La implementacion exige una fase nueva con alcance, archivos, riesgos y pruebas aprobados antes de empezar (propuesta prevista: v0.2.3).~~ Realizada (v0.2.3-v0.2.4).
- No modifica ninguna decision anterior (ADR-0001 a ADR-0007). ADR-0004 sigue abierta.

## Pendiente relacionado (no resuelto aqui)
El limite de lectura de 5 MiB (`MAX_READ_BYTES`) tambien afecta a la completitud (`too_large`) y necesita su propia decision documentada: ver `docs/phase-0/hito-0B-informe-cierre.md`, seccion 14.

## Actualizacion v0.2.8 (8 dic 2026; solo documentacion)
- **Capa 1 (prevencion de ruta), capa 2 (recuento externo) y capa 3 (estados `unverified`, `count_matches`, `count_mismatch`) estan implementadas** (v0.2.3-v0.2.4), junto con el ImportLedger y los veredictos de T06. La capa 2 funciona como **entrada manual de dos numeros** (recuento y errores), **sin comando sugerido**: el comando de la fase A es NO RECUPERADO.
- **Validacion:** automatica en Windows PowerShell 5.1 hasta v0.2.7 (`check` 35/498, `test:ext` 33, `lint:ext` 0/0/0, `audit` 0, mutacion 18/18) y manual en la UI para los casos de recuento (v0.2.3; nivel M). Ver `hito-0B-informe-cierre.md` seccion 17.
- **El recuento externo no se exporta** (decision firme del usuario, v0.2.4): vive solo en memoria.
- **Lo que NO cambia:** `count_matches` solo prueba que los recuentos coinciden, no que la lectura sea correcta. **No se ha repetido T06 con la ruta larga real** en Chrome ni Firefox con las capas activas, asi que **R-RUTAS y T06 siguen abiertos** y esta ADR no los cierra.
- El limite `MAX_READ_BYTES` de 5 MiB sigue sin decision documentada (`hito-0B-informe-cierre.md` 14.3; opciones en `plantilla-cierre-0B.md`). *(Superado en v0.2.9: decision 14.3 = A, ver ADR-0009.)*

## Actualizacion v0.2.9 (8 dic 2026; solo documentacion)
- El hito 0-B queda **aprobado condicionalmente** (opcion 11 = B); el usuario **no** aprobo el cierre de T06 ni de R-RUTAS. Esta ADR no los cierra: **R-RUTAS sigue critico y abierto**, T06 sin cerrar (no se ha repetido con la ruta larga real). Ver `hito-0B-informe-cierre.md` seccion 18.
- `MAX_READ_BYTES`: ver ADR-0009 (se mantiene; `too_large` es informacion no recuperada).
