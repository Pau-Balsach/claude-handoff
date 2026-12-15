import { browser } from 'wxt/browser';
import { defineContentScript } from 'wxt/utils/define-content-script';
import { CONTENT_SCRIPT_VERSION } from '../lib/messages';
import type { ContentPingResponse, ContentRequest } from '../lib/messages';
import { encodeBase64, fetchChatWithOriginals, fetchProject, runProbe } from '../lib/probe/probe-run';
import { failure } from '../lib/probe/probe-types';

/**
 * Script de contenido (T09 + sonda 0.5 + exportacion de chat, Fase 3). Privacidad:
 *  - NO lee el DOM, NO lee el titulo, NO lee conversaciones salvo lo que pidan la SONDA o la exportacion.
 *  - `ping-content`: solo expone location.origin y document.readyState.
 *  - `probe-run` (0.5) y `chat-export` (Fase 3): SOLO bajo peticion explicita de la pagina de diagnostico, en el marco
 *    principal. Mismas 2 URL de lista cerrada del mismo origen (ver lib/probe/probe-guard.ts). Al cargar NO hace ninguna peticion.
 *  - Unico punto de lectura de la ruta (`chatContext`, en memoria, solo para el UUID del chat) y unico punto de red
 *    (`fetchFn`), compartidos por todos los manejadores. Asi el bundle conserva exactamente una lectura y una llamada.
 */
export default defineContentScript({
  matches: ['https://claude.ai/*'],
  runAt: 'document_idle',
  main() {
    const fetchFn: typeof fetch = (u, i) => fetch(u, i);
    const chatContext = (): { origin: string; pathname: string } => ({ origin: location.origin, pathname: location.pathname });

    browser.runtime.onMessage.addListener((raw: unknown, _sender: unknown, sendResponse: (r: unknown) => void) => {
      const msg = raw as ContentRequest;
      if (msg?.type === 'ping-content') {
        const r: ContentPingResponse = {
          ok: true,
          origin: location.origin,
          readyState: document.readyState,
          scriptVersion: CONTENT_SCRIPT_VERSION,
        };
        sendResponse(r);
        return false;
      }
      if (msg?.type === 'probe-run') {
        if (window !== window.top) return false; // solo el marco principal
        let violated = false;
        const onViolation = (e: Event): void => {
          if (String((e as { violatedDirective?: unknown }).violatedDirective ?? '').startsWith('connect-src')) violated = true;
        };
        document.addEventListener('securitypolicyviolation', onViolation);
        runProbe({
          ...chatContext(),
          fetchFn,
          violated: () => violated,
        })
          .catch(() => failure('network_error'))
          .then((outcome) => sendResponse(outcome))
          .finally(() => document.removeEventListener('securitypolicyviolation', onViolation));
        return true; // respuesta asincrona
      }
      if (msg?.type === 'chat-export') {
        if (window !== window.top) return false;
        let violated = false;
        const onViolation = (e: Event): void => {
          if (String((e as { violatedDirective?: unknown }).violatedDirective ?? '').startsWith('connect-src')) violated = true;
        };
        document.addEventListener('securitypolicyviolation', onViolation);
        fetchChatWithOriginals({ ...chatContext(), fetchFn, violated: () => violated })
          .then((r) => {
            if (!r.ok) return { ok: false as const, category: r.category };
            return {
              ok: true as const,
              detail: r.detail,
              originals: r.originals.map((o) => (o.ok ? { fileName: o.fileName, ok: true as const, b64: encodeBase64(o.bytes) } : { fileName: o.fileName, ok: false as const, category: o.category })),
            };
          })
          .catch(() => ({ ok: false as const, category: 'network_error' }))
          .then((r) => sendResponse(r))
          .finally(() => document.removeEventListener('securitypolicyviolation', onViolation));
        return true;
      }
      if (msg?.type === 'project-export') {
        if (window !== window.top) return false;
        let violated = false;
        const onViolation = (e: Event): void => {
          if (String((e as { violatedDirective?: unknown }).violatedDirective ?? '').startsWith('connect-src')) violated = true;
        };
        document.addEventListener('securitypolicyviolation', onViolation);
        fetchProject({ ...chatContext(), fetchFn, violated: () => violated }, { withChats: true })
          .then((r) => {
            if (!r.ok) return r;
            // Los binarios viajan en base64 (la mensajeria no conserva Uint8Array).
            const chats = (r.parts.chats ?? []).map((c) => ({
              uuid: c.uuid,
              name: c.name,
              detail: c.detail,
              originals: c.originals.map((o) => (o.ok ? { fileName: o.fileName, ok: true as const, b64: encodeBase64(o.bytes) } : { fileName: o.fileName, ok: false as const, category: o.category })),
            }));
            return { ok: true as const, parts: { ...r.parts, chats } };
          })
          .catch(() => ({ ok: false as const, category: 'network_error' }))
          .then((r) => sendResponse(r))
          .finally(() => document.removeEventListener('securitypolicyviolation', onViolation));
        return true;
      }
      return false;
    });
    void browser.runtime
      .sendMessage({ type: 'content-loaded', origin: location.origin, readyState: document.readyState })
      .catch(() => undefined);
  },
});
