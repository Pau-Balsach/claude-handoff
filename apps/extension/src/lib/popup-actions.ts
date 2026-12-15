/**
 * Acciones del popup (extraer chat / extraer proyecto). Misma logica que los botones de la pagina de diagnostico, pero con
 * mensajes de error comprensibles y con deteccion de la pestana: se prefiere la pestana ACTIVA de la ventana actual.
 * Sin red propia: solo `tabs.sendMessage` al script de contenido de claude.ai. No guarda contenido.
 */
import { browser } from 'wxt/browser';
import { buildFullProjectExport } from './project-export';
import type { SerializedProjectChat } from './project-export';
import type { ProjectFetch } from './probe/probe-run';
import { WebExportError, buildWebChatExport } from './web-export';

export type Kind = 'chat' | 'project';

export interface PopupApi {
  tabs: {
    query(q: { url?: string | string[]; active?: boolean; currentWindow?: boolean }): Promise<{ id?: number; url?: string }[]>;
    sendMessage(id: number, msg: unknown): Promise<unknown>;
  };
  permissions: { contains(p: { origins: string[] }): Promise<boolean> };
}

const PATTERNS: Record<Kind, string[]> = {
  chat: ['https://claude.ai/chat/*'],
  project: ['https://claude.ai/project/*', 'https://claude.ai/projects/*'],
};

const MESSAGES: Record<string, string> = {
  permission_missing: 'Falta el permiso de acceso a claude.ai. Concédelo desde el menú de la extensión.',
  no_chat_tab: 'No hay ningún chat de claude.ai abierto. Abre uno y vuelve a pulsar.',
  no_project_tab: 'No hay ningún proyecto de claude.ai abierto (la dirección empieza por claude.ai/project/).',
  multiple_chat_tabs: 'Hay varios chats abiertos y ninguno está a la vista. Deja delante el que quieras exportar.',
  multiple_project_tabs: 'Hay varios proyectos abiertos y ninguno está a la vista. Deja delante el que quieras exportar.',
  content_unreachable: 'No se pudo hablar con la página. Recarga la pestaña de claude.ai (F5) y vuelve a intentarlo.',
  schema_changed: 'claude.ai ha cambiado su formato interno y no se pudo leer. No se generó ningún paquete.',
  nothing_to_export: 'Esa conversación no tiene nada que exportar.',
  export_failed: 'No se pudo generar el paquete. No se descargó nada.',
  network_error: 'Falló la conexión con claude.ai. Inténtalo de nuevo.',
  not_found: 'claude.ai no encontró ese elemento. ¿Sigue existiendo?',
  unauthorized: 'claude.ai pide iniciar sesión de nuevo. Inicia sesión y reintenta.',
  rate_limited: 'claude.ai limitó las peticiones. Espera un minuto y reintenta.',
};

export const friendly = (code: string): string => MESSAGES[code] ?? `No se pudo completar la operación (${code}). No se generó ningún paquete.`;

export type FindTab = { ok: true; tabId: number } | { ok: false; code: string };

/** Pestana a exportar: la activa de esta ventana si encaja; si no, la unica que encaje; si hay varias, error. */
export async function findTab(kind: Kind, api: PopupApi = browser as unknown as PopupApi): Promise<FindTab> {
  try {
    if (!(await api.permissions.contains({ origins: ['https://claude.ai/*'] }))) return { ok: false, code: 'permission_missing' };
    const active = await api.tabs.query({ url: PATTERNS[kind], active: true, currentWindow: true });
    if (active.length === 1 && active[0]?.id !== undefined) return { ok: true, tabId: active[0].id };
    const all = await api.tabs.query({ url: PATTERNS[kind] });
    if (all.length === 0) return { ok: false, code: kind === 'chat' ? 'no_chat_tab' : 'no_project_tab' };
    if (all.length > 1) return { ok: false, code: kind === 'chat' ? 'multiple_chat_tabs' : 'multiple_project_tabs' };
    const id = all[0]?.id;
    return id === undefined ? { ok: false, code: 'content_unreachable' } : { ok: true, tabId: id };
  } catch {
    return { ok: false, code: 'content_unreachable' };
  }
}

export type ActionResult = { ok: true; zip: Uint8Array; zipName: string; summary: string } | { ok: false; code: string; message: string };
const fail = (code: string): ActionResult => ({ ok: false, code, message: friendly(code) });

function decodeOriginals(list: unknown): { originals: { fileName: string | null; bytes: Uint8Array }[]; failed: Record<string, number> } {
  const originals: { fileName: string | null; bytes: Uint8Array }[] = [];
  const failed: Record<string, number> = {};
  for (const o of Array.isArray(list) ? (list as { fileName?: unknown; ok?: unknown; b64?: unknown; category?: unknown }[]) : []) {
    if (o.ok === true && typeof o.b64 === 'string') {
      const bin = atob(o.b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      originals.push({ fileName: typeof o.fileName === 'string' ? o.fileName : null, bytes });
    } else {
      const c = typeof o.category === 'string' ? o.category : 'network_error';
      failed[c] = (failed[c] ?? 0) + 1;
    }
  }
  return { originals, failed };
}

const humanBytes = (n: number): string => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export async function exportChat(opts: { redact: boolean }, api: PopupApi = browser as unknown as PopupApi): Promise<ActionResult> {
  const tab = await findTab('chat', api);
  if (!tab.ok) return fail(tab.code);
  let raw: unknown;
  try {
    raw = await api.tabs.sendMessage(tab.tabId, { type: 'chat-export' });
  } catch {
    return fail('content_unreachable');
  }
  const r = raw as { ok?: unknown; detail?: unknown; category?: unknown; originals?: unknown } | undefined;
  if (!r || r.ok !== true) return fail(typeof r?.category === 'string' ? r.category : 'schema_changed');
  try {
    const { originals, failed } = decodeOriginals(r.originals);
    const out = await buildWebChatExport(r.detail, { redact: opts.redact, originals, originalsFailed: failed });
    const s = out.summary;
    if (s.messages === 0) return fail('nothing_to_export');
    const extra = [`${s.messages} mensajes`, `${s.files} archivos reconstruidos`, s.originals.downloaded > 0 ? `${s.originals.downloaded} adjuntos originales` : ''].filter(Boolean).join(' · ');
    return { ok: true, zip: out.zip, zipName: out.zipName, summary: `Chat exportado: ${extra} · ${humanBytes(s.zipBytes)}${opts.redact ? ` · ${s.redactionTotal} secretos enmascarados` : ''}` };
  } catch (e) {
    return fail(e instanceof WebExportError ? 'nothing_to_export' : 'export_failed');
  }
}

export async function exportProject(opts: { redact: boolean }, api: PopupApi = browser as unknown as PopupApi): Promise<ActionResult> {
  const tab = await findTab('project', api);
  if (!tab.ok) return fail(tab.code);
  let raw: unknown;
  try {
    raw = await api.tabs.sendMessage(tab.tabId, { type: 'project-export' });
  } catch {
    return fail('content_unreachable');
  }
  const r = raw as { ok?: unknown; parts?: unknown; category?: unknown } | undefined;
  if (!r || r.ok !== true || typeof r.parts !== 'object' || r.parts === null) return fail(typeof r?.category === 'string' ? r.category : 'schema_changed');
  try {
    const out = await buildFullProjectExport(
      r.parts as ProjectFetch & { chats?: SerializedProjectChat[] },
      (detail, o) => buildWebChatExport(detail, { redact: opts.redact, originals: o.originals, originalsFailed: o.originalsFailed }),
      { redact: opts.redact },
    );
    const chats = /chats exportados=(\d+) de (\d+)/.exec(out.summary);
    return { ok: true, zip: out.zip, zipName: out.zipName, summary: `Proyecto exportado${chats ? `: ${chats[1]} de ${chats[2]} chats` : ''} · ${humanBytes(out.zip.length)}` };
  } catch {
    return fail('export_failed');
  }
}
