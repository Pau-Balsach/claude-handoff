/**
 * TAREA 0.5 - Guardia de la unica via de red de la sonda. Modulo puro: el `fetch` real se INYECTA (deps.fetchFn); el
 * unico sitio del codigo distribuido que llama a fetch en el script de contenido es la lambda que lo inyecta.
 *
 * Garantias (probadas en test/unit/probe-guard.test.ts):
 *  - solo GET, solo https://claude.ai, solo las formas de ruta de la lista cerrada (organizaciones, detalle de chat y 5 rutas de proyecto), sin credenciales en la URL ni fragmento;
 *  - sin redirecciones, sin cache, sin referrer; maximo MAX_PROBE_REQUESTS peticiones por ejecucion;
 *  - tiempo y tamano acotados; el cuerpo se lee a trozos y se aborta al pasar MAX_PROBE_BYTES;
 *  - ningun mensaje de error ni cuerpo de respuesta sale de aqui: solo una categoria cerrada y, como mucho, el
 *    codigo HTTP numerico.
 */
import { MAX_FILE_DOWNLOADS, MAX_PROBE_BYTES, MAX_PROBE_REQUESTS, PROBE_ORIGIN, PROBE_TIMEOUT_MS } from './probe-types';
import type { ProbeCategory } from './probe-types';

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const UUID_RE = new RegExp(`^${UUID}$`, 'i');
const CHAT_PATH_RE = new RegExp(`^/chat/(${UUID})/?$`, 'i');
const ORGS_PATH = '/api/organizations';
const DETAIL_PATH_RE = new RegExp(`^/api/organizations/${UUID}/chat_conversations/${UUID}$`, 'i');
const DETAIL_QUERY = '?tree=True&rendering_mode=messages&render_all_tools=true';

export const isUuid = (v: unknown): v is string => typeof v === 'string' && UUID_RE.test(v);

/** UUID del chat a partir del pathname. Se usa SOLO en memoria para construir la URL; nunca se guarda ni se publica. */
export function chatUuidFromPathname(pathname: string): string | null {
  const m = CHAT_PATH_RE.exec(typeof pathname === 'string' ? pathname : '');
  return m?.[1] ?? null;
}

export const orgsUrl = (origin: string): string => `${origin}${ORGS_PATH}`;
export function detailUrl(origin: string, orgId: string, convId: string): string | null {
  return isUuid(orgId) && isUuid(convId) ? `${origin}${ORGS_PATH}/${orgId}/chat_conversations/${convId}${DETAIL_QUERY}` : null;
}

/** Lista cerrada de URL permitidas. Cualquier otra cosa (otro host, puerto, credenciales, query distinta...) es falso. */
export function isAllowedProbeUrl(raw: unknown, origin: string): boolean {
  if (typeof raw !== 'string' || origin !== PROBE_ORIGIN) return false;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }
  if (u.origin !== PROBE_ORIGIN || u.protocol !== 'https:' || u.username !== '' || u.password !== '' || u.port !== '' || u.hash !== '') return false;
  if (u.pathname === ORGS_PATH) return u.search === '';
  if (DETAIL_PATH_RE.test(u.pathname)) return u.search === DETAIL_QUERY;
  return isAllowedProjectPath(u.pathname, u.search);
}

// ---------------- Proyectos de claude.ai (direcciones observadas en la propia pagina; solo lectura) ----------------
const PROJECT_PATH_RE = new RegExp(`^/api/organizations/${UUID}/projects/${UUID}(?:/(docs|files|conversations_v2))?$`, 'i');
const PROJECT_PAGE_RE = new RegExp(`^/projects?/(${UUID})/?$`, 'i');
export const PROJECT_DETAILS_QUERY = '?include_has_sync_sources=true&include_counts=true';
export const PROJECT_DOCS_COMPACT_QUERY = '?compact=true';
const PROJECT_CONVERSATIONS_QUERY_RE = /^\?limit=\d{1,3}&offset=\d{1,5}$/;

function isAllowedProjectPath(pathname: string, search: string): boolean {
  const m = PROJECT_PATH_RE.exec(pathname);
  if (!m) return false;
  switch (m[1]?.toLowerCase()) {
    case undefined:
      return search === PROJECT_DETAILS_QUERY;
    case 'docs':
      return search === '' || search === PROJECT_DOCS_COMPACT_QUERY;
    case 'files':
      return search === '';
    default:
      return PROJECT_CONVERSATIONS_QUERY_RE.test(search); // conversations_v2
  }
}

/** UUID del proyecto a partir del pathname de la pagina (`/project/<uuid>`). Solo en memoria. */
export function projectUuidFromPathname(pathname: string): string | null {
  return PROJECT_PAGE_RE.exec(typeof pathname === 'string' ? pathname : '')?.[1] ?? null;
}

export interface ProjectUrls {
  details: string;
  docs: string;
  docsCompact: string;
  files: string;
  conversations: string;
}
export function projectUrls(origin: string, orgId: string, projectId: string): ProjectUrls | null {
  if (!isUuid(orgId) || !isUuid(projectId)) return null;
  const base = `${origin}${ORGS_PATH}/${orgId}/projects/${projectId}`;
  return {
    details: `${base}${PROJECT_DETAILS_QUERY}`,
    docs: `${base}/docs`,
    docsCompact: `${base}/docs${PROJECT_DOCS_COMPACT_QUERY}`,
    files: `${base}/files`,
    conversations: `${base}/conversations_v2?limit=100&offset=0`,
  };
}

// ADR-0014: UNICA forma de descarga de originales: GET /api/organizations/<org>/files/<file>/contents (sin query; verificado con un chat real: `original_asset.url` termina en `/contents`).
const FILE_CONTENT_RE = new RegExp(`^/api/organizations/${UUID}/files/${UUID}/contents?$`, 'i');

export function fileContentUrl(origin: string, orgId: string, fileId: string): string | null {
  return origin === PROBE_ORIGIN && isUuid(orgId) && isUuid(fileId) ? `${origin}/api/organizations/${orgId}/files/${fileId}/contents` : null;
}

export function isAllowedFileUrl(raw: unknown, origin: string): boolean {
  if (typeof raw !== 'string' || origin !== PROBE_ORIGIN) return false;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }
  return u.origin === PROBE_ORIGIN && u.protocol === 'https:' && u.username === '' && u.password === '' && u.port === '' && u.hash === '' && u.search === '' && FILE_CONTENT_RE.test(u.pathname);
}

export type BytesResult = { ok: true; bytes: Uint8Array } | { ok: false; category: ProbeCategory };

/** Descarga binaria acotada (ADR-0014). Misma disciplina que guardedGetJson: sin redirecciones, sin cache, tamano y tiempo. */
export async function guardedGetBytes(deps: GuardDeps, budget: ProbeBudget, url: string, maxBytes: number): Promise<BytesResult> {
  if (!isAllowedFileUrl(url, deps.origin) || budget.used >= MAX_FILE_DOWNLOADS) return { ok: false, category: 'guard_rejected' };
  budget.used += 1;
  const ctrl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    ctrl.abort();
  }, PROBE_TIMEOUT_MS);
  try {
    let res: Response;
    try {
      res = await deps.fetchFn(url, { method: 'GET', credentials: 'same-origin', redirect: 'error', cache: 'no-store', referrerPolicy: 'no-referrer', headers: { accept: '*/*' }, signal: ctrl.signal });
    } catch {
      if (timedOut) return { ok: false, category: 'timeout' };
      return { ok: false, category: deps.violated?.() ? 'blocked_by_csp' : 'network_error' };
    }
    if (!res.ok) return { ok: false, category: categoryForStatus(res.status) };
    const declared = Number(res.headers?.get?.('content-length'));
    if (Number.isFinite(declared) && declared > maxBytes) return { ok: false, category: 'too_large' };
    const chunks: Uint8Array[] = [];
    let bytes = 0;
    try {
      const reader = res.body?.getReader();
      if (reader) {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          bytes += value.byteLength;
          if (bytes > maxBytes) {
            void reader.cancel().catch(() => undefined);
            return { ok: false, category: 'too_large' };
          }
          chunks.push(value);
        }
      } else {
        const buf = new Uint8Array(await res.arrayBuffer());
        if (buf.byteLength > maxBytes) return { ok: false, category: 'too_large' };
        chunks.push(buf);
        bytes = buf.byteLength;
      }
    } catch {
      return { ok: false, category: timedOut ? 'timeout' : 'network_error' };
    }
    const all = new Uint8Array(bytes);
    let off = 0;
    for (const c of chunks) {
      all.set(c, off);
      off += c.byteLength;
    }
    return { ok: true, bytes: all };
  } finally {
    clearTimeout(timer);
  }
}

export interface GuardDeps {
  origin: string;
  /** Unica puerta a la red. En el script de contenido es `(u, i) => fetch(u, i)`. */
  fetchFn: (url: string, init: RequestInit) => Promise<Response>;
  /** Opcional: informa de una violacion CSP `connect-src` observada durante la peticion. */
  violated?: () => boolean;
}
export class ProbeBudget {
  used = 0;
  constructor(readonly limit: number = MAX_PROBE_REQUESTS) {}
}
export type GuardResult = { ok: true; json: unknown; bytes: number } | { ok: false; category: ProbeCategory; status: number | null };
const fail = (category: ProbeCategory, status: number | null = null): GuardResult => ({ ok: false, category, status });

export function categoryForStatus(status: number): ProbeCategory {
  if (status === 401 || status === 403) return 'not_logged_in';
  if (status === 404) return 'not_found';
  if (status === 429) return 'rate_limited';
  return 'network_error';
}

export async function guardedGetJson(
  deps: GuardDeps,
  budget: ProbeBudget,
  url: string,
  opts: { maxBytes?: number; timeoutMs?: number } = {},
): Promise<GuardResult> {
  const maxBytes = opts.maxBytes ?? MAX_PROBE_BYTES;
  const timeoutMs = opts.timeoutMs ?? PROBE_TIMEOUT_MS;
  if (!isAllowedProbeUrl(url, deps.origin) || budget.used >= budget.limit) return fail('guard_rejected');
  budget.used += 1;

  const ctrl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    ctrl.abort();
  }, timeoutMs);
  try {
    let res: Response;
    try {
      res = await deps.fetchFn(url, {
        method: 'GET',
        credentials: 'same-origin',
        redirect: 'error',
        cache: 'no-store',
        referrerPolicy: 'no-referrer',
        headers: { accept: 'application/json' },
        signal: ctrl.signal,
      });
    } catch {
      if (timedOut) return fail('timeout');
      return fail(deps.violated?.() ? 'blocked_by_csp' : 'network_error');
    }
    if (!res.ok) return fail(categoryForStatus(res.status), res.status);

    const declared = Number(res.headers?.get?.('content-length'));
    if (Number.isFinite(declared) && declared > maxBytes) return fail('too_large', res.status);

    let bytes = 0;
    const chunks: Uint8Array[] = [];
    try {
      const reader = res.body?.getReader();
      if (reader) {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          bytes += value.byteLength;
          if (bytes > maxBytes) {
            void reader.cancel().catch(() => undefined);
            return fail('too_large', res.status);
          }
          chunks.push(value);
        }
      } else {
        const buf = new Uint8Array(await res.arrayBuffer());
        bytes = buf.byteLength;
        if (bytes > maxBytes) return fail('too_large', res.status);
        chunks.push(buf);
      }
    } catch {
      return fail(timedOut ? 'timeout' : 'network_error', res.status);
    }
    const all = new Uint8Array(bytes);
    let off = 0;
    for (const c of chunks) {
      all.set(c, off);
      off += c.byteLength;
    }
    try {
      return { ok: true, json: JSON.parse(new TextDecoder().decode(all)) as unknown, bytes };
    } catch {
      return fail('schema_changed', res.status); // JSON invalido: el mensaje del SyntaxError podria llevar contenido
    }
  } finally {
    clearTimeout(timer);
  }
}
