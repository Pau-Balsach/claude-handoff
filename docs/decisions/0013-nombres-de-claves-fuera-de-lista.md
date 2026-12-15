# ADR-0013 Nombres de claves fuera de lista en las referencias de archivo (enmienda parcial de ADR-0012)

Estado: aceptada por el usuario (opcion 1), v0.3.8.

## Contexto
La sonda de 0.5 solo contaba las claves de las referencias de archivo que no estan en la lista cerrada, sin nombrarlas (ADR-0012). Para decidir si la descarga de adjuntos (tarea 3.1) es viable hace falta saber el nombre de esas claves: puede haber una URL o un identificador de descarga entre ellas.

## Decision
Se publica el **nombre** de cada clave fuera de lista de las referencias de archivo, solo si cumple el filtro estricto `^[a-z][a-z0-9_]{0,39}$`, en orden alfabetico, con un maximo de 12. Todo lo demas (nombres que no cumplen el filtro, exceso sobre 12) se cuenta en `otherFileRefKeyNamesDropped` y nunca se publica.

## Alcance y limites
- Solo claves de las referencias de archivo (`file_ref`). Las claves de nivel superior y de mensaje siguen sin nombrarse.
- Nunca se publican valores, nombres de fichero, UUID ni contenido. Un nombre que contenga datos (p. ej. un correo o un espacio) no cumple el filtro y se descarta.
- El filtro es heuristico: una clave con nombre sensible pero con forma valida (p. ej. `user_token`) SI se publicaria. Por eso el nombre se muestra y el usuario lo revisa antes de compartir el informe.
- La lista cerrada de endpoints, los permisos y la CSP no cambian.

## Consecuencias
- Pruebas: `splitKeyNames` (filtro, maximo, conteo de descartados) en `probe-shape.test.ts`.
- Texto de pantalla de la sonda: incluye los nombres publicados y el numero no publicado.

Ampliacion (v0.3.9): cada nombre publicado lleva ademas su tipo de valor, de la lista cerrada VALUE_TYPES. Sigue sin publicarse ningun valor.

Ampliacion (v0.3.10, aprobada por el usuario): dentro de un objeto fuera de lista se publican sus claves de primer nivel como `padre.hijo` con tipo de valor. Mismo filtro por segmento, maximo 12. Sin valores. No se profundiza mas de un nivel.
