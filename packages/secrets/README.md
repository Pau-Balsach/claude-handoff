# secrets

Deteccion y redaccion de secretos en TEXTO y en estructuras JSON (Fase 2). Modulo puro: sin red, sin `storage`, sin consola.

- `redactText(text)` / `redactDeep(value)` devuelven una COPIA redactada (nunca modifican la entrada) y recuentos por categoria. Los recuentos y el informe **nunca** contienen el valor ni su posicion.
- Es idempotente: redactar un texto ya redactado no cambia nada.
- **No garantiza encontrar todos los secretos** (heuristicas por patron). La revision humana previa a compartir sigue siendo obligatoria (plan, seccion 9.2). Las claves `password/passwd/pwd` con valor solo en minusculas se redactan unicamente con `=` o con valor entrecomillado (`password=correcthorse`, `"pwd": "correcthorse"`); `password: correcthorse` en prosa, marcadores (`required`, `undefined`...) y claves `token/secret/api_key` solo-minusculas siguen sin detectarse (limitacion conocida, cubierta en pruebas).
- Categorias: `private_key`, `anthropic_key`, `openai_key`, `aws_access_key`, `github_token`, `slack_token`, `google_api_key`, `jwt`, `bearer_token`, `url_credentials`, `assignment`.
