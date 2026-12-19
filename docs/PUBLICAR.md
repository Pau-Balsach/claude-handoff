# Guía paso a paso para publicar Claude Handoff

Orden recomendado: **A) preparar → C) Firefox (y Zen) → B) GitHub → E) después de publicar.** (Chrome y Edge: no se publican en tienda, por decisión propia.)
Marca cada casilla al terminar. Los pasos marcados con 👤 solo puedes hacerlos tú (cuentas, pagos, formularios); el resto ya está preparado en este repositorio.

> **Zen no necesita publicación aparte.** Zen instala las extensiones desde la tienda de Firefox (addons.mozilla.org). Publicar en Firefox cubre a Zen. (La tienda propia de Zen, *Zen Mods*, es solo para temas visuales.)

---

## A. Preparación (≈30 min)

- [x] **A1. 👤 Decide tres cosas (hecho: nombre "Claude Handoff", identificador aleatorio, licencia MIT) antes de publicar** (después cuesta cambiarlas):
  1. **Nombre.** Decidido: "Claude Handoff". Ojo: lleva la marca "Claude"; si una tienda pide cambiarlo, se cambia `name` en `apps/extension/wxt.config.ts`.
  2. **Identificador de Firefox:** hoy `el identificador de apps/extension/wxt.config.ts`. Una vez publicado **no se puede cambiar**. Si prefieres uno con tu dominio real, cámbialo ahora en `apps/extension/wxt.config.ts` (y en `apps/extension/test/build/builds.test.ts`).
  3. **Licencia:** el repositorio usa MIT (cualquiera puede usar y modificar el código). Si prefieres otra, cambia `LICENSE` y `"license"` en `package.json`.
- [x] **A2. 👤 Rellena los huecos (hecho: correo y usuario de GitHub; la fecha de la política es 15/12/2026 y debes actualizarla si publicas otro día) entre corchetes** (busca `[` en estos ficheros): `docs/store/POLITICA_DE_PRIVACIDAD.md`, `docs/store/PRIVACY_POLICY.md`, `docs/store/FICHA_Y_PERMISOS.md`, `SECURITY.md`, `README.md`. Necesitas: la fecha de publicación, un **correo de contacto** y la dirección de tu repositorio (la tendrás en el paso B3).
- [x] **A3. Comprueba que todo pasa** (hecho: 793 pruebas + 35 de compilación, validador de Firefox sin avisos) (desde la carpeta del proyecto, en PowerShell):
  ```powershell
  npm ci
  npm run check:all
  ```
  Debe terminar con las pruebas y el validador de Firefox **sin errores**. Un aviso conocido: `npm audit` muestra **3 avisos moderados en `css-what`**, que llega por `web-ext` (herramienta de desarrollo que no va dentro de la extensión). La corrección automática exige versiones antiguas de `web-ext`, así que se deja tal cual y se documenta en `docs/REVISION_AMO.md`. Si `npm run check:all` acaba con el código 1 solo por `npm audit`, es esperado: el resto está bien.
- [x] **A4. Genera los ZIP para las tiendas** (hecho; compilación reproducible comprobada)
  ```powershell
  npm run zip:firefox   # crea el ZIP de Firefox y el ZIP de fuentes
  npm run zip:chrome    # crea el ZIP de Chrome
  ```
  Quedan en `apps/extension/builds/`:
  - `claude-handoff-<versión>-firefox.zip` → para Firefox
  - `claude-handoff-<versión>-sources.zip` → código fuente (lo pide Firefox)
  - `claude-handoff-<versión>-chrome.zip` → para Chrome

## B. GitHub

> Estado: repositorio **público**. Release v0.3.11 creada con el ZIP de Chrome (B6). B7 y B8 hechos. Publicado.

- [x] **B1. 👤 Cuenta:** crea una en https://github.com (activa la verificación en dos pasos).
- [x] **B2. 👤 Instala Git:** https://git-scm.com/download/win (acepta las opciones por defecto). Cierra y reabre PowerShell. Comprueba con `git --version`.
- [x] **B3. 👤 Crea el repositorio:** en GitHub, *New repository* → nombre `claude-handoff` → **Public** → **no** marques "Add a README" ni licencia (ya los tienes). Copia la dirección que te da, tipo `https://github.com/Pau-Balsach/claude-handoff.git`.
- [x] **B4. Sube el código** (desde la carpeta del proyecto):
  ```powershell
  git init
  git add .
  git status
  ```
  **Antes de seguir, mira la lista de `git status`:** no debe aparecer ningún `.zip`, `node_modules`, `builds`, ni datos reales (el `.gitignore` ya los excluye). Si todo es correcto:
  ```powershell
  git commit -m "Primera version publica"
  git branch -M main
  git remote add origin https://github.com/Pau-Balsach/claude-handoff.git
  git push -u origin main
  ```
  (GitHub te pedirá iniciar sesión en el navegador la primera vez.)
- [x] **B5. Revisa en la web** que se ven el README y la licencia, y que la pestaña *Actions* muestra el CI en verde (puede tardar un minuto).
- [x] **B6. Crea la Release:** en el repositorio → *Releases* → *Draft a new release* → etiqueta `v0.3.11` → adjunta los tres ZIP del paso A4 → *Publish release*.
- [ ] **B7. Datos del repositorio (About):** pulsa el engranaje junto a *About* y pega:
  - *Description:* `Exporta la conversación o el proyecto de claude.ai abierto a un ZIP local para continuar en otra cuenta. No sube nada.`
  - *Topics:* `claude, claude-ai, browser-extension, webextension, firefox, zen-browser, chrome-extension`
  - *Website:* déjalo vacío hasta que la extensión esté aprobada en Firefox; entonces pon la ficha de addons.mozilla.org.
- [x] **B8. 👤 Guarda estas dos direcciones** (las pedirán las tiendas):
  - Repositorio: `https://github.com/Pau-Balsach/claude-handoff`
  - Política de privacidad: `https://github.com/Pau-Balsach/claude-handoff/blob/main/docs/store/POLITICA_DE_PRIVACIDAD.md` (y la versión en inglés `PRIVACY_POLICY.md`)
  
  Vuelve al paso A2, pon la dirección del repositorio donde falte y sube el cambio: `git add . ; git commit -m "Enlaces" ; git push`.

## C. Firefox (y por tanto Zen)

> Estado: **publicada** (aprobada automáticamente el 19/12/2026). Ficha: https://addons.mozilla.org/addon/claude-handoff/

Gratis. Pueden pasar horas o varios días hasta la aprobación; si el revisor pide aclaraciones llegan por correo.

- [x] **C1. 👤 Cuenta:** en https://addons.mozilla.org entra con una cuenta de Mozilla/Firefox (créala si no tienes; activa la verificación en dos pasos).
- [x] **C2.** Menú *Developer Hub* → **Submit a New Add-on**.
- [x] **C3.** Elige **"On this site"** (publicación pública en la tienda). Es la opción que permite instalar con un clic, también desde Zen.
- [x] **C4.** Sube `claude-handoff-<versión>-firefox.zip`. Espera a que termine la validación automática (no debe dar errores).
- [x] **C5. Código fuente:** cuando pregunte si usas minificado/empaquetado, responde **Yes** y sube `claude-handoff-<versión>-sources.zip`. Las instrucciones para el revisor están en `docs/REVISION_AMO.md` (ya van dentro del ZIP de fuentes); pega también su contenido en el campo *Notes to reviewer*. La compilación es reproducible: ya se comprobó que el ZIP de fuentes genera los mismos ficheros.
- [x] **C6. Rellena la ficha** (copia los textos de `docs/store/FICHA_Y_PERMISOS.md`):
  - *Name*, *Summary* (descripción corta) y *Description* (larga; puedes poner ES y EN).
  - *Categories*: elige la más cercana (por ejemplo *Other* o *Productivity*).
  - *Support site*: la dirección de *Issues* de tu GitHub. *Support email*: paubalsoj@gmail.com.
  - *License*: MIT.
  - *Privacy policy*: pega el texto de `PRIVACY_POLICY.md` (AMO lo guarda en la propia ficha).
  - *Screenshots*: sube al menos 2 (ver sección F).
  - *Notes to reviewer*: usa el texto del final de `FICHA_Y_PERMISOS.md` + las instrucciones de compilación.
- [x] **C7.** *Submit Version*. Recibirás un correo cuando se apruebe.
- [x] **C8. Para Zen:** cuando esté aprobada, la ficha de AMO es la que usan los usuarios de Zen (*Ctrl+Shift+A* → buscar → *Añadir*, o desde el enlace de la ficha). No hay nada más que enviar. Pon el enlace de la ficha en el `README.md`.

> **Si Firefox la rechaza o tarda mucho:** puedes subirla como **"On your own"** (autodistribución). Mozilla la **firma** pero no aparece en la tienda; la distribuyes tú desde la Release de GitHub y se instala en Firefox y Zen con un clic sobre el `.xpi` firmado. Es útil como plan B.

## D. Chrome y Edge: no se publican en tienda (decisión tomada)

Chrome Web Store cuesta 5 USD y Microsoft Edge Add-ons exige una cuenta y una ficha aparte. Se deciden no publicar en ninguna de las dos. Los usuarios de Chrome, Edge, Brave u otros navegadores Chromium instalan el ZIP de la Release de GitHub en modo desarrollador (instrucciones en el README). No hay pasos que hacer en esta fase.

## E. Después de publicar

Firefox aprobó la versión 0.3.11 automáticamente. Un revisor humano puede revisarla más adelante y pedir cambios; llegaría un correo a paubalsoj@gmail.com con los pasos.

- [x] Enlace de la ficha en el README (hecho: https://addons.mozilla.org/addon/claude-handoff/).
- [ ] Pon el enlace en el campo *Website* del repositorio (About, paso B7).
- [ ] Comprueba en Zen que la extensión se instala desde el enlace de la tienda (no con "Cargar complemento temporal").
- [ ] **Actualizar una versión:** sube el número `"version"` en `apps/extension/package.json` (siempre mayor que el anterior), ejecuta `npm run check:all` y `npm run zip:firefox ; npm run zip:chrome`, y sube los ZIP a cada tienda (*Upload new version*). **Nunca cambies el identificador de Firefox.**
- [ ] **Si claude.ai cambia su formato interno**, la extensión mostrará un error claro en lugar de exportar a medias. Es lo previsible: habrá que ajustar el lector y publicar una versión nueva.
- [ ] Repasa de vez en cuando las **condiciones de uso de Anthropic** y las políticas de las tiendas.

## F. Capturas de pantalla (opcionales)

**Para qué sirven:** aparecen en la página pública de la extensión en addons.mozilla.org, para que la gente vea cómo funciona antes de instalarla. También puedes ponerlas en el README de GitHub. **No son obligatorias en Firefox**, así que puedes publicar sin ellas y añadirlas después desde *Gestionar lista*.

**Qué capturar (cuatro):**
1. El popup con "Chat de claude.ai detectado" y los cuatro botones.
2. El mensaje de éxito tras extraer ("Chat exportado: N mensajes…").
3. El ZIP abierto mostrando las dos carpetas `1_ENTREGA_NUEVA_CUENTA` y `2_ARCHIVO_COMPLETO`.
4. El `LEEME_PRIMERO.txt` abierto.

**Reglas:** usa un chat de prueba, nunca uno real, y que no se vea ningún dato personal, correo ni clave. Formato recomendado: 1280×800 PNG. Haz la captura con `Win + Shift + S`, pégala en Paint y recorta.

## G. Si algo se rechaza

| Motivo habitual | Qué responder |
|---|---|
| "Lee el contenido de otro sitio web" | Es el propósito único y está declarado: solo claude.ai, solo al pulsar un botón, solo lectura, sin enviar nada. Remite a la política de privacidad y a `docs/permisos.md`. |
| "Pide demasiados permisos" | Solo pide `storage` y acceso a `https://claude.ai/*`. No pide `tabs`, `downloads`, `scripting` ni `cookies`. |
| "No puedo reproducir la compilación" (Firefox) | Remite a `docs/REVISION_AMO.md`; la compilación se verificó idéntica byte a byte. |
| Uso de la marca "Claude" en el nombre | Cambia el nombre (paso A1) y reenvía. |