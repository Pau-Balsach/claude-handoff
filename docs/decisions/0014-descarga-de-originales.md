# ADR-0014 Descarga de originales de adjuntos (tarea 3.1, paso 2)

Estado: aprobada por el usuario, v0.3.11.

## Contexto
La sonda (ADR-0012, enmendado por ADR-0013) mostro que un adjunto con `original_asset` trae una `url` con la forma `/api/organizations/<org>/files/<file>/contents` (`file_variant: original`). Es el fichero original, en el mismo origen `claude.ai`.

## Decision
- Se anade UNA forma de URL a la lista cerrada de la guardia de red, solo para la exportacion de un chat: `GET https://claude.ai/api/organizations/<uuid>/files/<uuid>/content`, sin query, sin fragmento, sin redirecciones.
- Una descarga por referencia, nunca mas de `MAX_FILE_DOWNLOADS` (32) por exportacion.
- Topes: `MAX_FILE_BYTES` = 8 MiB por fichero y `MAX_FILE_TOTAL_BYTES` = 24 MiB por exportacion (provisionales; los binarios grandes se declaran).
- Lo que falla (estado HTTP, tamano, timeout, CSP, red) se cuenta por categoria cerrada en el resumen. Nunca se publica el nombre del fichero en el resumen ni el identificador.
- Los originales se copian al ZIP en `originales/` con un `INDICE.json` (SHA-256, tamano). Son binarios tal cual; **no se escanean en busca de secretos** y el indice lo declara.
- La sonda de diagnostico NO descarga nada: solo la exportacion del chat.

## Sin cambios
Permisos (`storage`, `https://claude.ai/*`), CSP (`connect-src 'none'`), sin `webRequest`, sin `nativeMessaging`, sin `downloads`. La descarga pasa por el mismo `fetchFn` del script de contenido: sigue habiendo una unica llamada `fetch` en el bundle.

## Limites conocidos
- Solo se descarga lo que tenga `original_asset` con la forma exacta. Un adjunto que solo tenga `extracted_content` se exporta por su texto, como antes.
- La forma de la URL se verifico en UN chat de prueba; el resto de adjuntos no esta medido.
- El ZIP sigue sin verificarse con un chat real hasta la prueba manual M1.

## Correccion (verificada con un chat real)
La URL real del original (`original_asset.url`, `file_variant: original`) termina en `/contents`, no en `/content`. Corregido en la guardia de red y en el reconocimiento de referencias; la forma `/content` ya no se usa.
