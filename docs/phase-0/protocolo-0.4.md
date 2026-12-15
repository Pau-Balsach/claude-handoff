# Protocolo de pruebas de la tarea 0.4 (v0.2.0)

Navegadores **oficiales**: Chrome y Firefox estable (perfil aparte solo para pruebas). **Experimental**: Zen (resultados en columna
separada; no validan Firefox). Sistema: Windows 11. Todo se prueba con **datos sinteticos**; no abras ni selecciones datos reales.

## 0. Preparacion
1. Descomprime `claude-handoff-v0.2.0-hito-0B-candidata.zip` en una carpeta nueva (por ejemplo `C:\dev\claude-handoff-v0.2.0`).
2. (Recomendado) Recompila: `npm ci` y `npm run check:all` (esperado: 133 + 25 pruebas, lint 0/0/0, 0 vulnerabilidades).
   Si no, usa los builds incluidos: `apps\extension\builds\chrome-mv3` y `apps\extension\builds\firefox-mv3`.
3. Ten a mano la carpeta sintetica: `fixtures\synthetic\claude-cowork\tree`.

## 1. Instalacion manual
### Chrome (158)
1. Abre `chrome://extensions`, activa **Modo de desarrollador**.
2. **Cargar descomprimida** -> selecciona la carpeta `apps\extension\builds\chrome-mv3`.
3. Si aparece **Errores** en la tarjeta de la extension, es un fallo de T01: copia el texto.
4. Fija el icono (puzzle) y pulsalo: debe abrir la pagina de diagnostico (T02).
5. Para T10: en la tarjeta de la extension pulsa **service worker** (abre DevTools del background) -> pestana **Network**.

### Firefox estable (perfil de pruebas separado)
1. Cierra Firefox. Abre `firefox.exe -P` (o `about:profiles`) y crea el perfil **claude-handoff-test**; ejecutalo con ese perfil.
2. Abre `about:debugging#/runtime/this-firefox` -> **Cargar complemento temporal...** -> selecciona
   `apps\extension\builds\firefox-mv3\manifest.json`.
3. Firefox puede preguntar o exigir conceder el acceso a `claude.ai`: en `about:addons` -> la extension -> **Permisos**. Anota que ocurrio (T09).
4. Pulsa el icono de la extension (menu de extensiones si no esta fijado) -> abre el diagnostico (T02).
5. Para T10: en `about:debugging` pulsa **Inspeccionar** en la extension -> pestana **Red**.
6. **Limitacion de la instalacion temporal:** Firefox la quita al cerrarse; hay que volver a cargarla. Ver T04.

### Zen (experimental, perfil de pruebas separado)
Igual que Firefox (`about:debugging` si Zen lo ofrece; si no, anotalo). Todo lo que salga aqui va a la columna **Zen** y **no cuenta** como Firefox.

## 2. Como ejecutar
En la pagina de diagnostico: pulsa **Ejecutar comprobaciones automaticas** y despues haz las pruebas manuales. En cada tarjeta, marca
tu veredicto (pass / fail / n/a) y escribe una nota si algo no es obvio. Al final: **Copiar al portapapeles** (JSON) y pegalo en la plantilla
`docs/phase-0/plantilla-resultados-0.4.md` (una por navegador). El JSON no contiene rutas ni contenido de ficheros; revisalo antes de compartirlo.

## 3. Pruebas
| ID | Como | Pasa si |
|---|---|---|
| **T01** Carga sin errores | Instalar. Mirar el panel de errores de la extension (Chrome: tarjeta; Firefox: consola de `about:debugging`) | No hay errores ni avisos de manifiesto |
| **T02** Icono abre diagnostico | Pulsar el icono de la barra | Se abre una pestana con la pagina |
| **T03** Pagina <-> background | Pulsar **Ping**. Esperar 1-2 min sin tocar nada y volver a pulsar | Responde; el JSON indica `service_worker` (Chrome) o `event_page` (Firefox/Zen) y si se reinicio (instancia distinta) |
| **T04** storage persiste | **Escribir marca**; recargar la pagina y pulsar **Leer marca**; recargar la extension; (Chrome) cerrar y reabrir el navegador | La marca sigue ahi. En Firefox/Zen con instalacion temporal el reinicio del navegador elimina la extension: anota que pasa al volver a cargarla (ver nota) |
| **T05** SHA-256 | Pulsar **Calcular SHA-256** | `pagina=ok background=ok` |
| **T06** Importar carpeta sintetica | **Elegir carpeta** -> `fixtures\synthetic\claude-cowork\tree` (el navegador pedira confirmacion de lectura) | Estado `pass`: 1 sesion, 5 registros de audit, solapamiento 2/1/1/1/0, 2 ficheros sensibles omitidos, 9 ficheros vistos. **Importante:** la carpeta contiene ficheros y carpetas *ocultas* (`.audit-key`, `.claude/`). Si el navegador no las entrega, T06 mostrara discrepancias (`totalFilesSeen`, `skippedSensitive`, `notReadByUi`, falta de transcript): **anotalo, es un hallazgo critico** porque las sesiones reales de Cowork y Claude Code viven en carpetas ocultas |
| **T07** Descargas | **Generar y descargar ZIP de prueba**; en PowerShell: `Get-FileHash .\claude-handoff-0.4-test.zip -Algorithm SHA256`. Descargar tambien el JSON | El hash es `bd77c802b1548a4a91b97c34c419e70cf047cd5d9feecfa044a3c4568b2b7245`; el ZIP se abre con 3 archivos |
| **T08** APIs | **Registrar APIs** | Estado `pass` (ninguna API contradice el diseno). Anota `showDirectoryPicker` y las filas de cada navegador |
| **T09** Script de contenido | Abrir `https://claude.ai` (basta la pantalla de inicio, **sin iniciar sesion**), recargar la pestana y pulsar **Comprobar pestanas** | `pass`. Si no, anota si Firefox exigio conceder el permiso |
| **T10** Cero red del background | DevTools del background (ver instalacion) abierto mientras haces T03 y T05 | **0 peticiones** en Network/Red |
| **T11** Importacion sin transmision | Hacer T06 con DevTools de la **pagina de diagnostico** abiertas en Network/Red | Estado `pass` (CSP bloquea la sonda, 0 origenes externos) **y** 0 peticiones en Network durante la importacion |
| **P01** Permisos | Pulsar **Comprobar permisos** y mirar el cuadro de permisos | Solo `storage` y `https://claude.ai/*`; "concedidos pero no declarados" vacio |

**Nota T04 en Firefox/Zen:** segun documentacion general de Mozilla (no verificada hoy), un complemento temporal se elimina al cerrar el navegador y
sus datos pueden o no conservarse. No reducimos la prueba: anota exactamente lo observado (tras recargar la extension y tras reabrir y volver a cargar).
Si la persistencia tras reinicio no se puede comprobar con instalacion temporal, se decidira contigo en la revision del hito (alternativa: Firefox Developer Edition o firma unlisted).

## 4. Criterios de cierre del hito 0-B
- **Chrome y Firefox estable:** T01-T08, T10, T11 y P01 en `pass`; T09 en `pass` o con su limitacion documentada. Cualquier `fail` o `n/a` se discute contigo.
- **Zen:** informativo, no bloquea.
- No se avanza a la tarea 0.5 sin tu aprobacion expresa del hito 0-B.

## 5. Addendum v0.2.2 (solo documentacion; las pruebas T01-T11 y P01 no cambian)
- **Longitud de ruta.** Antes de T06, anota la **longitud** (numero de caracteres) de la ruta completa del fichero mas profundo y de la carpeta importada. **No anotes la ruta.**
- **T06 se ejecuta desde una ruta corta** (por ejemplo `C:\ch`). Es una precaucion, no una garantia.
- **T06-L (informativa):** repetir T06 con la carpeta en una ruta larga. Resultado conocido (informado por el usuario): **FAIL** en Chrome (error visible, `notReadByUi` 3 en vez de 2) y en Firefox (omision silenciosa, `totalFilesSeen` 8 en vez de 9). Ver `riesgo-rutas-largas.md`.
- **Criterio de cierre.** T06 **no esta cerrada**. Este addendum no cambia el criterio de cierre del hito 0-B de la seccion 4 ni lo da por cumplido: la relacion entre T06-L y ese criterio queda **pendiente de tu decision**.
- Recuento externo (PowerShell) y estados `unverified`/`count_matches`/`count_mismatch`: direccion aprobada (ADR-0008), **no implementada**; no forman parte de esta version del protocolo.
- Un PASS manual nunca debe ocultar un FAIL automatico.
