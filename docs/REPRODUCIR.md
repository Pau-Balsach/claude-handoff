# Como reproducir las comprobaciones

Sirve para Windows 11, macOS y Linux. Requiere Node.js 22.12 o superior (Vitest 5 exige `^22.12 || ^24 || >=26`).

```powershell
cd claude-handoff-v0.3.3
npm ci               # instala EXACTAMENTE las versiones de package-lock.json
npm run check        # TypeScript estricto + pruebas (v0.3.3: 706 en 48 archivos; v0.3.2: 677 en 44; v0.3.1: 623 en 41; v0.3.0: 603; v0.2.7-v0.2.9: 498 en 35)
npm run check:all    # + build de la extension, pruebas de build (33), web-ext lint y npm audit
npm audit            # auditoria de dependencias (esperado: found 0 vulnerabilities)
npm run env-report   # resumen del entorno para pegar en informes (sin rutas ni datos personales)
```
Si `npm ci` falla (por ejemplo, por una plataforma distinta de la del lock), usa `npm install` y anota la diferencia.

## Resultado esperado
- `tsc`: sin salida ni errores.
- Vitest: v0.3.3: `Test Files 48 passed (48)` y `Tests 706 passed (706)` (v0.3.2: 44 / 677; v0.3.0: 603) (Linux; no verificado en Windows); `npm run test:ext`: `Tests 35 passed (35)`. Historico: v0.2.7 dio 35/498 y 33 en tu Windows PowerShell 5.1.
- `web-ext lint`: `errors 0, notices 0, warnings 0`.
- `npm audit`: `found 0 vulnerabilities`.

## Cuando reportes un resultado
Pega la salida de `npm run env-report` y la de `npm run check`. Si una prueba falla, pega el nombre y el mensaje; no la omitas.
Una comprobacion cuenta como "verificada" solo para el entorno exacto en el que se ejecuto.

## Notas
- `package-lock.json` esta incluido y debe versionarse. Fue generado en Linux con Node 22; el lock de npm contiene las dependencias
  opcionales de todas las plataformas, pero eso **no se ha probado con `npm ci` en Windows**: si difiere, confirmalo y regeneramos el lock.
- Las pruebas usan solo fixtures sinteticos. Ver `fixtures/synthetic/README.md`.

## Rutas largas en Windows (R-RUTAS; cerrado segun el usuario desde v0.3.3, ver `docs/phase-0/riesgo-rutas-largas.md` seccion 10)
La importacion manual de carpetas puede fallar (Chrome: error visible) u omitir ficheros sin avisar (Firefox) cuando la ruta completa es muy larga (caso observado: 264 caracteres). Mecanismo exacto **no demostrado**.
- Al probar T06 u otras importaciones, copia la carpeta a una ruta corta (por ejemplo `C:\ch`) y **anota la longitud de la ruta**, no la ruta.
- Esto es una precaucion, no una garantia. La deteccion y el recuento externo (ADR-0008) la deteccion preventiva y el ledger estan implementados; el recuento externo esta implementado solo como entrada manual de dos numeros (sin comando validado incorporado) en v0.2.4.
- Detalle: `docs/phase-0/riesgo-rutas-largas.md`.

## Mutacion de salidas publicas (TAREA 6.2/6.3)
`node tools/mutation-6-2.mjs` -> esperado `40/40 mutaciones detectadas. Ficheros restaurados.` (v0.2.9: 18/18; M19-M27 son de la sonda 0.5; M28-M33 de 0.5-bis; M34-M40 de la Fase 2 basica y la medicion 0.6) (ejecutar con el arbol limpio; `--restore` si se interrumpe).
