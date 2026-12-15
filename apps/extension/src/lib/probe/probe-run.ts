/**
 * TAREA 0.5 - Orquestador de la sonda (corre en el script de contenido). Modulo puro: todo lo externo se inyecta.
 * Flujo: pathname -> UUID del chat (solo en memoria) -> GET organizaciones -> GET detalle -> informe de forma.
 * Maximo 2 peticiones. Sin reintentos. Ningun error sale con su mensaje: solo categoria cerrada.
 */
import { chatUuidFromPathname, detailUrl, fileContentUrl, guardedGetBytes, guardedGetJson, isUuid, orgsUrl, projectUrls, projectUuidFromPathname, ProbeBudget } from './probe-guard';
import type { GuardDeps } from './probe-guard';
import { buildProbeShape } from './probe-shape';
import { MAX_FILE_BYTES, MAX_FILE_TOTAL_BYTES, PROBE_SCHEMA, failure } from './probe-types';
import type { ProbeCategory, ProbeOutcome } from './probe-types';

export interface ProbeRunDeps extends GuardDeps {
  pathname: string;
}

/** Acepta `[ {uuid}, ... ]` o `{ organizations: [...] }`. Devuelve el primer UUID valido y cuantas organizaciones hay. */
export function pickOrg(json: unknown): { orgId: string | null; count: number } {
  const list = Array.isArray(json)
    ? json
    : typeof json === 'object' && json !== null && Array.isArray((json as { organizations?: unknown }).organizations)
      ? (json as { organizations: unknown[] }).organizations
      : null;
  if (!list) return { orgId: null, count: 0 };
  for (const o of list) {
    const id = typeof o === 'object' && o !== null ? (o as { uuid?: unknown }).uuid : undefined;
    if (isUuid(id)) return { orgId: id, count: list.length };
  }
  return { orgId: null, count: list.length };
}

export async function runProbe(deps: ProbeRunDeps): Promise<ProbeOutcome> {
  const convId = chatUuidFromPathname(deps.pathname);
  if (!convId) return failure('no_chat_tab');
  const budget = new ProbeBudget();
  try {
    const orgs = await guardedGetJson(deps, budget, orgsUrl(deps.origin));
    if (!orgs.ok) return failure(orgs.category, orgs.status, budget.used);
    const { orgId, count } = pickOrg(orgs.json);
    if (!orgId) return failure('schema_changed', null, budget.used);
    const url = detailUrl(deps.origin, orgId, convId);
    if (!url) return failure('guard_rejected', null, budget.used);

    const detail = await guardedGetJson(deps, budget, url);
    if (!detail.ok) return failure(detail.category, detail.status, budget.used);
    const shape = buildProbeShape({ detail: detail.json, orgCount: count, requests: budget.used, responseBytes: detail.bytes });
    return { schema: PROBE_SCHEMA, ok: true, shape };
  } catch {
    return failure('schema_changed', null, budget.used); // p. ej. el parser lanzo con una forma inesperada
  }
}

/**
 * Exportacion del chat abierto (Fase 3): MISMAS 2 URL de lista cerrada, mismo guardia, maximo 2 peticiones, solo GET.
 * Devuelve la conversacion completa (JSON) al llamante; este modulo no la guarda ni la registra.
 */
export async function fetchChatDetail(deps: ProbeRunDeps): Promise<{ ok: true; detail: unknown } | { ok: false; category: string }> {
  const convId = chatUuidFromPathname(deps.pathname);
  if (!convId) return { ok: false, category: 'no_chat_tab' };
  const budget = new ProbeBudget();
  try {
    const orgs = await guardedGetJson(deps, budget, orgsUrl(deps.origin));
    if (!orgs.ok) return { ok: false, category: orgs.category };
    const { orgId } = pickOrg(orgs.json);
    if (!orgId) return { ok: false, category: 'schema_changed' };
    const url = detailUrl(deps.origin, orgId, convId);
    if (!url) return { ok: false, category: 'guard_rejected' };
    const detail = await guardedGetJson(deps, budget, url);
    if (!detail.ok) return { ok: false, category: detail.category };
    return { ok: true, detail: detail.json };
  } catch {
    return { ok: false, category: 'schema_changed' };
  }
}

// ---------------- ADR-0014: originales de adjuntos (solo para la exportacion del chat) ----------------

export interface OriginalRef {
  orgId: string;
  fileId: string;
  fileName: string | null;
}

const ORIGINAL_PATH_RE = /^\/api\/organizations\/([0-9a-f-]{36})\/files\/([0-9a-f-]{36})\/contents$/i;

/** Busca `original_asset.url` en el detalle y extrae org y fichero SOLO si la ruta tiene la forma exacta. Sin duplicados. */
export function collectOriginalRefs(detail: unknown): OriginalRef[] {
  const out: OriginalRef[] = [];
  const seen = new Set<string>();
  const walk = (o: unknown): void => {
    if (Array.isArray(o)) {
      o.forEach(walk);
      return;
    }
    if (typeof o !== 'object' || o === null) return;
    const rec = o as Record<string, unknown>;
    const oa = rec['original_asset'];
    if (typeof oa === 'object' && oa !== null && !Array.isArray(oa)) {
      const url = (oa as Record<string, unknown>)['url'];
      const path = typeof url === 'string' ? url.split('?')[0] ?? '' : '';
      const m = ORIGINAL_PATH_RE.exec(path);
      if (m && isUuid(m[1]) && isUuid(m[2]) && !seen.has(m[2])) {
        seen.add(m[2]);
        out.push({ orgId: m[1], fileId: m[2], fileName: typeof rec['file_name'] === 'string' ? rec['file_name'] : null });
      }
    }
    Object.values(rec).forEach(walk);
  };
  walk(detail);
  return out;
}

export type OriginalOutcome = { fileName: string | null; ok: true; bytes: Uint8Array } | { fileName: string | null; ok: false; category: ProbeCategory };

/** Base64 sin desbordar la pila (para mandar binarios por mensajeria). */
export function encodeBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** Detalle del chat (como fetchChatDetail) + descarga de originales, con topes por fichero, total y numero. */
export async function fetchChatWithOriginals(deps: ProbeRunDeps): Promise<{ ok: true; detail: unknown; originals: OriginalOutcome[] } | { ok: false; category: string }> {
  const base = await fetchChatDetail(deps);
  if (!base.ok) return base;
  const budget = new ProbeBudget();
  const guardDeps = { origin: deps.origin, fetchFn: deps.fetchFn, ...(deps.violated ? { violated: deps.violated } : {}) };
  const originals: OriginalOutcome[] = [];
  let total = 0;
  for (const r of collectOriginalRefs(base.detail)) {
    const url = fileContentUrl(deps.origin, r.orgId, r.fileId);
    if (!url) {
      originals.push({ fileName: r.fileName, ok: false, category: 'guard_rejected' });
      continue;
    }
    if (total >= MAX_FILE_TOTAL_BYTES) {
      originals.push({ fileName: r.fileName, ok: false, category: 'too_large' });
      continue;
    }
    const res = await guardedGetBytes(guardDeps, budget, url, MAX_FILE_BYTES);
    if (!res.ok) {
      originals.push({ fileName: r.fileName, ok: false, category: res.category });
      continue;
    }
    if (total + res.bytes.byteLength > MAX_FILE_TOTAL_BYTES) {
      originals.push({ fileName: r.fileName, ok: false, category: 'too_large' });
      continue;
    }
    total += res.bytes.byteLength;
    originals.push({ fileName: r.fileName, ok: true, bytes: res.bytes });
  }
  return { ok: true, detail: base.detail, originals };
}

// ---------------- Proyectos de claude.ai (solo lectura; las partes que fallen no abortan el resto) ----------------

export type ProjectPart = { ok: true; json: unknown } | { ok: false; category: string; status: number | null };
export interface ProjectChat {
  uuid: string;
  name: string | null;
  detail: ProjectPart;
  originals: OriginalOutcome[];
}
export interface ProjectFetch {
  details: ProjectPart;
  docs: ProjectPart;
  docsCompact: ProjectPart;
  files: ProjectPart;
  conversations: ProjectPart;
  /** Solo con `withChats`: detalle (y originales de adjuntos) de cada chat de la primera pagina de la lista. */
  chats?: ProjectChat[];
  /** `true` si la lista de chats declara mas paginas de las leidas. */
  moreChats?: boolean;
}

const MAX_PROJECT_CHATS = 25;

/** Lee el proyecto abierto: organizaciones + 5 GET de lista cerrada (detalle, docs, docs compactos, ficheros y chats). Maximo 6 peticiones. */
export async function fetchProject(deps: ProbeRunDeps, opts: { withChats?: boolean } = {}): Promise<{ ok: true; parts: ProjectFetch } | { ok: false; category: string }> {
  const projectId = projectUuidFromPathname(deps.pathname);
  if (!projectId) return { ok: false, category: 'no_project_tab' };
  const budget = new ProbeBudget(opts.withChats === true ? 6 + MAX_PROJECT_CHATS : 6);
  try {
    const orgs = await guardedGetJson(deps, budget, orgsUrl(deps.origin));
    if (!orgs.ok) return { ok: false, category: orgs.category };
    const { orgId } = pickOrg(orgs.json);
    if (!orgId) return { ok: false, category: 'schema_changed' };
    const urls = projectUrls(deps.origin, orgId, projectId);
    if (!urls) return { ok: false, category: 'guard_rejected' };
    const get = async (u: string): Promise<ProjectPart> => {
      const r = await guardedGetJson(deps, budget, u);
      return r.ok ? { ok: true, json: r.json } : { ok: false, category: r.category, status: r.status };
    };
    const details = await get(urls.details);
    const docs = await get(urls.docs);
    const docsCompact = await get(urls.docsCompact);
    const files = await get(urls.files);
    const conversations = await get(urls.conversations);
    const parts: ProjectFetch = { details, docs, docsCompact, files, conversations };
    if (opts.withChats === true && conversations.ok) {
      const cj = conversations.json;
      const pg = typeof cj === 'object' && cj !== null && !Array.isArray(cj) ? (cj as { pagination?: unknown }).pagination : undefined;
      if (typeof pg === 'object' && pg !== null && (pg as { has_more?: unknown }).has_more === true) parts.moreChats = true;
      const list = Array.isArray(cj) ? cj : typeof cj === 'object' && cj !== null && Array.isArray((cj as { data?: unknown }).data) ? ((cj as { data: unknown[] }).data) : [];
      const guardDeps = { origin: deps.origin, fetchFn: deps.fetchFn, ...(deps.violated ? { violated: deps.violated } : {}) };
      const fileBudget = new ProbeBudget();
      let total = 0;
      const chats: ProjectChat[] = [];
      for (const item of list.slice(0, MAX_PROJECT_CHATS)) {
        const rec = typeof item === 'object' && item !== null ? (item as Record<string, unknown>) : {};
        const id = rec['uuid'];
        if (!isUuid(id)) continue;
        const url = detailUrl(deps.origin, orgId, id);
        const name = typeof rec['name'] === 'string' ? rec['name'] : null;
        if (!url) {
          chats.push({ uuid: id, name, detail: { ok: false, category: 'guard_rejected', status: null }, originals: [] });
          continue;
        }
        const detail = await get(url);
        const originals: OriginalOutcome[] = [];
        if (detail.ok) {
          for (const ref of collectOriginalRefs(detail.json)) {
            const fu = fileContentUrl(deps.origin, ref.orgId, ref.fileId);
            if (!fu) {
              originals.push({ fileName: ref.fileName, ok: false, category: 'guard_rejected' });
              continue;
            }
            if (total >= MAX_FILE_TOTAL_BYTES) {
              originals.push({ fileName: ref.fileName, ok: false, category: 'too_large' });
              continue;
            }
            const res = await guardedGetBytes(guardDeps, fileBudget, fu, MAX_FILE_BYTES);
            if (!res.ok) originals.push({ fileName: ref.fileName, ok: false, category: res.category });
            else if (total + res.bytes.byteLength > MAX_FILE_TOTAL_BYTES) originals.push({ fileName: ref.fileName, ok: false, category: 'too_large' });
            else {
              total += res.bytes.byteLength;
              originals.push({ fileName: ref.fileName, ok: true, bytes: res.bytes });
            }
          }
        }
        chats.push({ uuid: id, name, detail, originals });
      }
      parts.chats = chats;
    }
    return { ok: true, parts };
  } catch {
    return { ok: false, category: 'schema_changed' };
  }
}
