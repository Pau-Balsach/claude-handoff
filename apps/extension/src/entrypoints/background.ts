import { browser } from 'wxt/browser';
import { defineBackground } from 'wxt/utils/define-background';
import { sha256Hex } from '@claude-handoff/core';
import { detectBackgroundKind } from '../lib/env';
import type { PingResponse, Request } from '../lib/messages';

/**
 * Background minimo. NO hace peticiones de red, NO lee pestanas, NO guarda contenido de usuario.
 * Solo: abre la pagina de diagnostico, responde a pings y calcula un SHA-256 de prueba.
 * Chrome lo ejecuta como service worker; Firefox/Zen como event page (WXT genera el manifiesto de cada uno).
 */
export default defineBackground(() => {
  const instanceId = crypto.randomUUID();
  const startedAt = Date.now();
  const kind = detectBackgroundKind(globalThis as unknown as Record<string, unknown>);
  let bgStarts = 0;

  // Contador de arranques: permite observar suspension/reactivacion del background (T03).
  const ready = (async () => {
    const stored = await browser.storage.local.get('bgStarts');
    bgStarts = (typeof stored['bgStarts'] === 'number' ? stored['bgStarts'] : 0) + 1;
    await browser.storage.local.set({ bgStarts, lastBgStart: new Date(startedAt).toISOString() });
  })();

  browser.action.onClicked.addListener(() => {
    void browser.tabs.create({ url: browser.runtime.getURL('/diagnostics.html') });
  });

  // Los listeners se registran de forma sincrona (requisito de MV3 para despertar el background).
  browser.runtime.onMessage.addListener((raw: unknown, _sender: unknown, sendResponse: (r: unknown) => void) => {
    const msg = raw as Request;
    (async () => {
      await ready;
      switch (msg.type) {
        case 'ping': {
          const r: PingResponse = { ok: true, kind, instanceId, startedAt, uptimeMs: Date.now() - startedAt, bgStarts };
          sendResponse(r);
          return;
        }
        case 'sha256':
          sendResponse({ ok: true, sha256: await sha256Hex(msg.text) });
          return;
        case 'content-loaded': {
          // Solo se guarda un contador y el ORIGEN (nunca la ruta ni el contenido de la pagina).
          const s = await browser.storage.local.get('contentLoads');
          const n = (typeof s['contentLoads'] === 'number' ? s['contentLoads'] : 0) + 1;
          await browser.storage.local.set({ contentLoads: n, lastContentOrigin: msg.origin });
          sendResponse({ ok: true });
          return;
        }
        case 'get-counters': {
          const s = await browser.storage.local.get(['contentLoads', 'lastContentOrigin']);
          sendResponse({
            ok: true,
            contentLoads: typeof s['contentLoads'] === 'number' ? s['contentLoads'] : 0,
            lastContentOrigin: typeof s['lastContentOrigin'] === 'string' ? s['lastContentOrigin'] : null,
          });
          return;
        }
        default:
          sendResponse({ ok: false, error: 'unknown message type' });
      }
    })().catch((e: unknown) => sendResponse({ ok: false, error: String(e) }));
    return true; // respuesta asincrona (valido en Chrome y Firefox)
  });
});
