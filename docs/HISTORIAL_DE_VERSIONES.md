# Historial de versiones y notas de desarrollo

> Este fichero era el README interno durante el desarrollo (hasta v0.3.3). Se conserva como registro historico; puede estar desfasado. El README actual esta en la raiz del repositorio y el detalle de cambios en `CHANGELOG.md`.

# claude-handoff

Herramienta de continuidad de proyectos para Claude: recupera el estado de trabajo (conversacion, archivos,
versiones, comandos) para continuarlo en otra cuenta. Objetivo: Chrome y Firefox (MV3). Procesamiento 100 % local.

**Version 0.3.3 (candidata) - Tarea 0.5 cerrada en Chrome y Firefox estable 162.0 (64-bit); T06/R-RUTAS cerrados segun el usuario; Fase 2 basica conectada a la extension: panel de exportacion local (ZIP con historial, `CONTINUAR.md` y prompt de continuacion; redaccion de secretos por defecto).** Permisos y CSP identicos a v0.3.2. Sin sesiones `.jsonl` locales en el Windows del usuario: ADR-0004 y `MAX_READ_BYTES` siguen abiertos por falta de datos (`docs/phase-0/protocolo-0.6.md`). Probado solo con fixtures sinteticos y navegador simulado; no exporta chats de claude.ai. Pendientes vigentes: `docs/phase-0/resultados-manuales-0.5.md` seccion 8.

**Version 0.3.2 (anterior) - Cierre de 0.5 en Chrome (sonda `ok`, hipotesis de la raiz editada confirmada), T06/R-RUTAS cerrados segun el usuario, Fase 2 basica (`packages/secrets` y `packages/export`, no conectados a la extension) e instrumentacion de la tarea 0.6 (`tools/measure-sessions.mjs`).** La extension no cambia de comportamiento, permisos ni CSP. Pendientes vigentes: `docs/phase-0/resultados-manuales-0.5.md` seccion 7.

**Version 0.3.1 (anterior) - Tarea 0.5-bis: ajuste de la sonda tras la primera ejecucion real en Chrome (bifurcacion en la raiz, mensajes fuera de ruta desglosados, claves en tres niveles, motivos de `partial`).** Permisos y CSP identicos a v0.3.0. Diagnostico y pendientes (T06, R-RUTAS, P11, P1/P3/P4/P5/P6/P7, Firefox estable vs. Zen, ADR-0004, `MAX_READ_BYTES`): `docs/phase-0/resultados-manuales-0.5.md`. La causa de `fuera_de_ruta=2` en tu chat real es una hipotesis: hay que volver a ejecutar la sonda.

**Version 0.3.0 (anterior) - Tarea 0.5: sonda de solo lectura de claude.ai (primera version con codigo nuevo desde v0.2.7).** Permisos y CSP sin cambios. Se ejecuta solo al pulsar un boton en la pagina de diagnostico, hace como mucho 2 GET al propio claude.ai desde el script de contenido y devuelve un informe de numeros, sin contenido. **No probada contra claude.ai real; las pruebas manuales M1-M6 estan `no hecho`** (`docs/phase-0/propuesta-0.5.md`, `protocolo-0.5.md`, ADR-0012). Usala solo con un chat de prueba tuyo. Hito 0-B sigue aprobado condicionalmente; T06 SIN cerrar y R-RUTAS CRITICO y ABIERTO; Firefox estable y P4 pendientes. Lo que sigue describe el estado heredado de v0.2.9:

**Version 0.2.9 (SOLO DOCUMENTACION: el codigo, las pruebas y los builds son identicos a v0.2.7/v0.2.8; v0.2.7 la valido el usuario en Windows PowerShell 5.1; los paquetes siguen en 0.2.0) - Hito 0-A cerrado; Hito 0-B (tarea 0.4) APROBADO CONDICIONALMENTE (opcion B: evidencia manual global, riesgos abiertos para 0.5/0.6). T06 SIN CERRAR y R-RUTAS CRITICO Y ABIERTO** (el usuario no aprobo su cierre). Siguen abiertos, entre otros: repetir T06 con ruta larga real en Chrome y Firefox, P1/P5/P7/P11, P3/P4 y verificar en Firefox estable (el unico Firefox registrado es Zen 1.25.1b en instalacion temporal; Chrome 158.0.8127.108 estable). Decisiones tomadas: Claude Code y Cowork en el MVP por importacion manual (ADR-0010), ADR-0004 abierta hasta la tarea 0.6, `MAX_READ_BYTES` = 5 MiB mantenido (ADR-0009), numeracion de fases del repositorio (ADR-0011). Estado y pendientes: `docs/phase-0/hito-0B-informe-cierre.md` seccion 18 y `docs/phase-0/R-RUTAS-PROGRESS.md` seccion 23. En T06 puedes aplicar un recuento externo (dos numeros) a la ultima importacion; el comando de la fase A esta registrado como **NO RECUPERADO** y el recuento **no se exporta**. Los `sessionIds` reales no salen en el informe (TAREA 6.1). Riesgo critico abierto **R-RUTAS** (rutas largas en Windows): ver `docs/phase-0/riesgo-rutas-largas.md` y ADR-0008 (tres capas implementadas; no cierran T06 ni R-RUTAS). Mientras tanto, importa carpetas desde una ruta corta (por ejemplo `C:\\ch`); no es una garantia. Incluye nucleo, fixtures sinteticos, parsers y un **esqueleto de extension** (tarea 0.4). Tarea 0.5: **no iniciada**. **No se ha usado ningun dato real** y Zen no valida Firefox (ver `docs/phase-0/hito-0B-informe-cierre.md`, `matriz-compatibilidad.md` y `protocolo-0.4.md`).

## Requisitos
- Node.js 22.12 o superior (probado con 22.23.5 y 24.15.0) y npm. Git (opcional, para GitHub).
- Windows 11, macOS o Linux. En Windows usa PowerShell o Windows Terminal.

## Instalacion y pruebas
```powershell
cd claude-handoff-v0.3.3
npm ci               # (o npm install) versiones exactas del lock
npm run check        # typecheck + pruebas (706 en 48 archivos en v0.3.3; 677 en 44 en v0.3.2; 623 en v0.3.1; 603 en v0.3.0; v0.2.7-v0.2.9 daban 498 en 35)
npm run check:all    # ademas: build de la extension, pruebas de build, web-ext lint, npm audit
npm test             # solo pruebas
npm audit            # esperado: 0 vulnerabilidades
npm run env-report   # entorno para pegar en informes
npm run gen:fixtures # regenera fixtures sinteticos (deterministas)
```
Resultado esperado en v0.3.3: `Test Files 48 passed`, `Tests 706 passed` (verificado en Linux; **no en Windows**). Historico: v0.2.7 dio 35/498 en verde en tu Windows PowerShell 5.1; v0.2.8 y v0.2.9 no cambian codigo ni pruebas, pero no se han re-ejecutado en Windows). `npm run test:ext` (35 pruebas en v0.3.0, verificadas en Linux; en tu Windows con v0.2.7: 2 archivos, 33 en verde) debes ejecutarlo tu: mi copia no incluye `apps/extension/test/build/`. Mas detalle en `docs/REPRODUCIR.md`. Si algo falla, no lo des por bueno: reportalo.

## Estructura
```
packages/core                      esquema neutral, certeza, hashes, rutas, emparejado de herramientas
packages/adapters-source/*         claude-web, claude-code, claude-cowork (origen)
packages/adapters-destination/*    (placeholder) destinos
packages/file-engine               replay de escrituras/ediciones, heredocs, mutaciones opacas
packages/{secrets,export,handoff}  Fase 2 basica (redaccion, exportador, CONTINUAR.md + prompt)
packages/version-engine           placeholder (Fase 4)
apps/extension                     esqueleto MV3 (tarea 0.4)  |  apps/native-host  placeholder (fase 6)
fixtures/synthetic                 datos inventados   |   fixtures/real  datos tuyos ya anonimizados (ignorado por git)
tools/                             gen-fixtures, package-release
docs/                              arquitectura, formato, privacidad, decisiones (ADR), resultados por fase
```

## Subirlo a GitHub (lo haces tu: yo no tengo acceso a tu cuenta)
```powershell
git init
git add .
git commit -m "v0.2.0 - Tarea 0.4 (candidata)"
# crea un repositorio VACIO y PRIVADO en GitHub y luego:
git remote add origin https://github.com/Pau-Balsach/claude-handoff.git
git branch -M main
git push -u origin main
git tag v0.2.0 && git push origin v0.2.0
```
`.gitignore` ya excluye `fixtures/real/`, `*.zip` y `.env`. Comprueba con `git status` antes de subir.

## Privacidad (resumen)
Nada sale de tu equipo. No se leen ficheros sensibles (`.audit-key`, `.claude.json`, `.env`, credenciales). Los
originales nunca se modifican ni se sobrescriben; la redaccion (fase 5) solo afectara a copias.
Detalle: `docs/privacy.md`.

## Licencia
MIT provisional, pendiente de la auditoria de licencias (tarea 0.8).
