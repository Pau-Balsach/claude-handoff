# ADR-0007 Permisos minimos y CSP sin red
Estado: aceptada (condiciones 3 y requisitos del usuario, 2026-12-06).
- Permisos: solo `storage` y host `https://claude.ai/*`; el resto en `docs/permisos.md`. Cualquier adicion requiere justificacion previa.
- CSP `extension_pages`: `connect-src 'none'`. La sonda de la pagina usa `fetch('data:...')`: si la CSP se aplica, se rechaza; si no, no hay trafico de red de todos modos.
- La importacion manual no lee ficheros sensibles (ni `text()` ni `arrayBuffer()`; probado con espias) y no tiene ninguna ruta de salida: solo lee, analiza y muestra un resumen sin rutas ni contenido.
- Limite honesto: la CSP no cubre al script de contenido ni a otras extensiones del navegador; por eso hay ademas A5 (estatico) y T10/T11 (observacion).
