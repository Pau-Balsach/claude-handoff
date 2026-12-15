# Resultados de pruebas 0.4 - plantilla

Rellena una copia por navegador. Pega el JSON de "Copiar al portapapeles" al final. No incluyas datos reales.

- Navegador y version (como aparece en `about:` / `chrome://version`):
- Perfil separado de pruebas (si/no):
- Fecha:
- Instalacion: (Chrome: descomprimida / Firefox-Zen: temporal)

| ID | Estado (pass/fail/n/a) | Observaciones (lo que viste, no lo que esperabas) |
|---|---|---|
| T01 | | |
| T02 | | |
| T03 | | (tipo de background, reinicio observado si/no) |
| T04 | | (tras recargar pagina / recargar extension / reiniciar navegador) |
| T05 | | |
| T06 | | |
| T07 | | (hash obtenido con Get-FileHash) |
| T08 | | (showDirectoryPicker, getBrowserInfo) |
| T09 | | (hizo falta conceder permiso a mano?) |
| T10 | | (peticiones vistas: 0?) |
| T11 | | (peticiones vistas durante la importacion: 0?) |
| P01 | | |

## JSON de diagnostico
```json
(pegar aqui)
```

## Campos adicionales (v0.2.2, provisionales)
La pagina de diagnostico de v0.2.0 **todavia no captura** estos campos: se rellenan a mano.
No incluyas rutas personales ni contenido de ficheros: solo numeros.

- Longitud de la ruta de la carpeta importada (caracteres):
- Longitud de la ruta del fichero mas profundo (caracteres):
- Ruta corta o larga (corta/larga):
- Recuento externo de ficheros (PowerShell) y numero de errores del comando (si se ejecuto):
- Ficheros vistos por la extension (`totalFilesSeen`) y `notReadByUi`:
- Motivo(s) de lectura fallida (`too_large`, `read_error`, nombre del error):
- Resultado automatico de la pagina (pass/fail) **separado** del veredicto manual. Un PASS manual no oculta un FAIL automatico.
