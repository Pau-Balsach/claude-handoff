# Registro de permisos (tarea 0.4)

Regla del usuario: **no se solicita ningun permiso que todavia no se necesite; cualquier permiso adicional debe justificarse
y aprobarse ANTES de incorporarse.** Esta lista esta verificada por pruebas (A3 y `permissions-env.test.ts`) y se muestra
en la pagina de diagnostico (declarados vs concedidos).

## Permisos aprobados y declarados
| Permiso | Para que | Alternativa descartada |
|---|---|---|
| `storage` | Guardar el estado de las pruebas y contadores del background (T03, T04) | `localStorage`: no existe en el background |
| host `https://claude.ai/*` | Solo para que el script de contenido de prueba (T09) responda a un ping | Inyeccion programatica (`scripting`): pediria otro permiso |

## Lo que NO se solicita (y como se cubre)
| No solicitado | Como se resuelve en 0.4 |
|---|---|
| `tabs` | `tabs.create` y `tabs.sendMessage` funcionan sin el; `tabs.query` filtra por URL gracias al host aprobado |
| `downloads` | Descargas con `<a download>` desde la pagina (T07) |
| `scripting`, `activeTab` | Script de contenido declarativo |
| `nativeMessaging` | Fase 6 (conector local) |
| `sidePanel` / `sidebar_action` | Se usa una pagina en pestana; el panel se evaluara mas adelante |
| `<all_urls>`, otros hosts | Nunca |
| Permisos opcionales | Ninguno declarado |

## Candidatos futuros (NO incorporados; requieren justificacion y aprobacion previas)
- 0.5 (**implementada en v0.3.0 sin permisos nuevos**, ADR-0012): lectura de la API privada de claude.ai desde el script de contenido (mismo host ya aprobado; fetch del mismo origen). Permisos y CSP identicos a v0.2.9 (probado: 0.5-A1).
- Fase 5/6: `downloads` (si se necesita guardar ZIP grandes) y `nativeMessaging` (conector).

## Conexiones externas
- CSP de las paginas de la extension: `script-src 'self'; object-src 'self'; connect-src 'none'`.
- Con `connect-src 'none'` el navegador bloquea fetch/XHR/WebSocket desde la pagina de diagnostico y el background.
- El script de contenido NO esta cubierto por esa CSP: por eso no contiene ninguna llamada de red (comprobado estaticamente en A5, comprobacion limitada).

## Nota v0.3.3
La exportacion local (descarga del ZIP por un enlace `download` de la propia pagina) **no requiere ni anade permisos**: `downloads` sigue siendo un candidato futuro no incorporado. Permisos y CSP identicos a v0.3.2 (comprobado por las pruebas de build).

## Nota v0.3.12
Exportar proyectos y el paquete unico **no anaden permisos ni cambian la CSP**: mismo host `https://claude.ai/*` y mismo `storage`. Las rutas nuevas (proyecto, docs, ficheros, conversaciones_v2) estan en la lista cerrada de `probe-guard.ts`. Texto de ficha y justificacion para tiendas: `docs/store/FICHA_Y_PERMISOS.md`.

## Nota v0.3.13 (popup)
Al pulsar el icono se abre un **popup** (`popup.html`, `action.default_popup`) con "Extraer chat", "Extraer proyecto", "Ejecutar tests automaticos" y "Menu y configuracion". **Sin permisos nuevos y misma CSP.** Usa `tabs.query` filtrado por URL (gracias al host aprobado) y `tabs.sendMessage` al script de contenido; no contiene `fetch`. Unico dato nuevo en `storage.local`: `popupRedact` (booleano, interruptor "Enmascarar secretos"). La pagina `diagnostics.html` sigue siendo el "menu": se abre con `#auto` para lanzar las comprobaciones automaticas.
