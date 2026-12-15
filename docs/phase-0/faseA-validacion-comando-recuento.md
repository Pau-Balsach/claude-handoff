# Fase A - Validacion de la plantilla de recuento externo (PowerShell)

Registro creado en v0.2.2 (solo documentacion). Estado de la Fase A: **aprobada por el usuario**.
Esto **no** es la implementacion de la capa 2 (ver ADR-0008); solo valida que una plantilla de comando funciona en un entorno concreto.

## 1. Entorno de la prueba
| Dato | Valor |
|---|---|
| Sistema | Windows 11 |
| Shell | Windows PowerShell 5.1 |
| Version | 5.1 |
| Build | 26100 |
| Revision | 10068 |
| Carpeta contada | El fixture original `fixtures/synthetic/claude-cowork/tree`, en su ubicacion original (ruta larga) |

## 2. Resultado
Salida informada: `archivos: 9 errores: 0`.

- Coincide con los 9 ficheros que contiene el fixture (incluidos los ocultos).
- Con la ruta original (larga) el comando **si** conto los 9 ficheros, usando el prefijo `\\?\`. Es decir, PowerShell con ese prefijo ve lo que el navegador no entrego en Firefox (omision, 8 de 9) y en Chrome (error en `cli-1/subagents/sub-1.jsonl`). Esto respalda que los ficheros existian, pero **no explica** el fallo del navegador.

## 3. Nivel de evidencia
**M**: resultado comunicado por el usuario, ejecutado por el usuario. **No** es una ejecucion independiente del desarrollador.

## 4. Alcance: lo que demuestra y lo que no
Demuestra: la plantilla, ejecutada por el usuario en Windows PowerShell 5.1 build 26100.10068, conto 9 ficheros y 0 errores sobre el fixture sintetico.

**No demuestra:**
- Compatibilidad con PowerShell 7 ni con otras versiones, otros sistemas o consolas.
- Que funcione con carpetas distintas del fixture (otros tamanos, enlaces simbolicos, permisos denegados, nombres con caracteres especiales).
- Que la UI de la extension la integre: la capa 2 no esta implementada.
- Que un recuento coincidente implique lectura correcta de los ficheros (ver ADR-0008).

## 5. Requisitos de la plantilla (aprobados como direccion, ver ADR-0008)
- Contar **todos** los ficheros, incluidos los ocultos.
- Manejar rutas largas con el prefijo `\\?\`.
- Explicar como copiar la ruta de la carpeta desde el Explorador de Windows.
- Informar de un **numero de errores**. Si el comando informa de errores (distinto de 0), el resultado es `unverified`: no se asigna `count_matches` ni `count_mismatch`.

## 6. Texto exacto del comando: NO RECUPERADO (decision del usuario, 8 dic 2026, v0.2.4)
**Estado oficial: NO RECUPERADO.** Por decision expresa del usuario, el repositorio documenta que el texto literal validado en la fase A no se recupero y **no se ofrece ningun comando como validado** (ni en este repositorio ni en la UI) hasta contar con ese texto literal. Si aparece (historial de la conversacion de la fase A), se registrara aqui tal cual, con su fecha y nivel de evidencia. Lo siguiente es el texto previo a esa decision, conservado:

El texto literal de la plantilla que el usuario ejecuto **no figura en el material disponible para esta entrega**. Para no introducir una version no validada como si lo estuviera, **no se reproduce aqui ningun comando**.
Pendiente: aportar el texto exacto validado (o recuperarlo del historial) para registrarlo literalmente en la entrega que implemente la capa 2. Hasta entonces la validacion de la Fase A queda asociada al texto que el usuario ejecuto, no a ninguno escrito en este repositorio.

## 7. Datos que debe guardar un informe (direccion aprobada)
Solo datos minimos: recuento externo, recuento de la extension, numero de errores del comando, longitudes de ruta. **Nunca** rutas personales ni contenido de ficheros.
