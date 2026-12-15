/**
 * Panel de exportacion local (Fase 2 basica, v0.3.3). Modulo puro: sin DOM, red ni almacenamiento.
 *
 * Toma el resultado en MEMORIA de la importacion de carpeta (Cowork / Claude Code) y construye un ZIP determinista
 * con `@claude-handoff/export` + `@claude-handoff/handoff`. Reglas:
 *  - Redaccion de secretos ACTIVADA por defecto (copia exportada; el original no se toca).
 *  - El ZIP es el producto y SI lleva contenido; el RESUMEN publico (`LocalExportSummary`) solo lleva numeros y
 *    codigos cerrados: es lo unico que la pagina muestra y lo unico que puede acabar en un informe.
 *  - Nombres de carpeta del ZIP = `sesion-NN` (nunca el id de sesion ni rutas). Orden por id de sesion: determinista.
 *  - Nada se guarda en `storage` ni se envia: la descarga la hace la pagina a peticion del usuario.
 */
import { zipSync } from 'fflate';
import { normalizePath, sha256Hex } from '@claude-handoff/core';
import { redactText } from '@claude-handoff/secrets';
import type { CoworkParseResult, CoworkSession, ImportedFile } from '@claude-handoff/adapter-claude-cowork';
import { ExportError } from '@claude-handoff/export';
import type { NotRecoveredCode } from '@claude-handoff/export';
import { buildHandoffPackage } from '@claude-handoff/handoff';
import type { HandoffPackageOptions } from '@claude-handoff/handoff';
import type { NotRead } from './folder-import';

export const LOCAL_EXPORT_INDEX_FORMAT = 'claude-handoff-export-index/1';
export const LOCAL_EXPORT_ZIP_NAME = 'claude-handoff-exportacion.zip';
const ROOT = 'claude-handoff-exportacion';
// Hora local DOS fija: el hash del ZIP no depende de la zona horaria (igual que zip-test.ts).
const MTIME = new Date(2026, 0, 1, 0, 0, 0);

export class LocalExportError extends Error {
  constructor(readonly code: 'nothing_to_export') {
    super(code);
    this.name = 'LocalExportError';
  }
}

/** Tope de bytes de originales (uploads/outputs) por ZIP. Lo que no cabe NO se descarta en silencio: se declara. */
export const MAX_ORIGINALS_TOTAL_BYTES = 128 * 1024 * 1024;
const ORIGINALS_DIR = 'originales';

export interface LocalExportOptions {
  /**
   * Ficheros tal como se importaron (con `text`/`bytes`). Si se aportan, los uploads/ y outputs/ de cada sesion se
   * copian al ZIP en `originales/sesion-NN/`. Sin ellos el comportamiento es el anterior (solo inventario).
   */
  originals?: readonly ImportedFile[];
  /** Por defecto true. Desactivarlo es una decision explicita del usuario y queda declarado en el manifiesto. */
  redact?: boolean;
  /** Senales explicitas de version final por versionId. Opcional: sin ellas, comportamiento identico al anterior. */
  versionSignals?: VersionSignalsInput;
}
export type VersionSignalsInput = NonNullable<HandoffPackageOptions['versionSignals']>;

const SIGNAL_KEYS = ['claudeMarkedFinal', 'userAccepted', 'usedByLaterTool', 'validatedLater'] as const;

/**
 * Valida el JSON de senales escrito por el usuario: objeto {versionId: {claudeMarkedFinal?, userAccepted?, usedByLaterTool?, validatedLater?}}
 * con booleanos. Texto vacio = sin senales. Ante cualquier error solo devuelve un codigo (nunca el texto ni la clave).
 */
export function parseVersionSignals(text: string): { ok: true; signals: VersionSignalsInput | undefined } | { ok: false; code: 'invalid_json' | 'invalid_shape' } {
  if (text.trim() === '') return { ok: true, signals: undefined };
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    return { ok: false, code: 'invalid_json' };
  }
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return { ok: false, code: 'invalid_shape' };
  const out: VersionSignalsInput = Object.create(null) as VersionSignalsInput;
  for (const [id, sig] of Object.entries(v)) {
    if (typeof sig !== 'object' || sig === null || Array.isArray(sig)) return { ok: false, code: 'invalid_shape' };
    const clean: Record<string, boolean> = {};
    for (const [k, val] of Object.entries(sig)) {
      if (!(SIGNAL_KEYS as readonly string[]).includes(k) || typeof val !== 'boolean') return { ok: false, code: 'invalid_shape' };
      clean[k] = val;
    }
    out[id] = clean;
  }
  return { ok: true, signals: out };
}
export interface LocalExportSummary {
  sessionsDetected: number;
  sessionsExported: number;
  sessionsWithoutTranscript: number;
  unassignedFiles: number;
  folderNotRead: { sensitiveFilename: number; tooLarge: number; readError: number };
  files: number;
  originals: { exported: number; bytes: number; redactedTextFiles: number; binaryNotScanned: number; omittedByLimit: number; withoutContent: number };
  zipBytes: number;
  zipSha256: string;
  redaction: { enabled: boolean; total: number };
  notRecovered: NotRecoveredCode[];
}
export interface LocalExport {
  zip: Uint8Array;
  zipName: string;
  summary: LocalExportSummary;
  /** Un prompt de continuacion por sesion exportada, en el mismo orden que `sesion-NN`. Contiene solo numeros y codigos. */
  prompts: string[];
}

const enc = (s: string): Uint8Array => new TextEncoder().encode(s);
const pad = (n: number): string => String(n).padStart(2, '0');

interface OriginalsResult {
  entries: Record<string, Uint8Array>;
  exported: number;
  bytes: number;
  redactedTextFiles: number;
  binaryNotScanned: number;
  omittedByLimit: number;
  withoutContent: number;
}

const safeFileName = (p: string): string => ((p.split('/').pop() ?? '').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^\.+/, '_').slice(0, 80) || 'sin-nombre');

/** Texto UTF-8 estricto (sin NUL) -> string; si no, null (se trata como binario). */
function strictText(b: Uint8Array): string | null {
  if (b.includes(0)) return null;
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(b);
  } catch {
    return null;
  }
}

/**
 * Copia los uploads/ y outputs/ de UNA sesion a `originales/<folder>/`. Nunca sobrescribe (prefijo secuencial por area),
 * los textos se redactan en la COPIA (si `redact`), los binarios van intactos y se declaran como no escaneados.
 * `budget.left` se comparte entre sesiones para respetar MAX_ORIGINALS_TOTAL_BYTES.
 */
async function buildOriginals(session: CoworkSession, folder: string, byPath: Map<string, ImportedFile>, redact: boolean, budget: { left: number }): Promise<OriginalsResult> {
  const r: OriginalsResult = { entries: {}, exported: 0, bytes: 0, redactedTextFiles: 0, binaryNotScanned: 0, omittedByLimit: 0, withoutContent: 0 };
  const sessionDir = session.recordPath.replace(/\.json$/, '/');
  const index: Record<string, unknown>[] = [];
  const counters: Record<string, number> = { uploads: 0, outputs: 0 };
  const sorted = [...session.files].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  for (const inv of sorted) {
    const rel = inv.path.startsWith(sessionDir) ? inv.path.slice(sessionDir.length) : inv.path;
    const src = byPath.get(inv.path);
    const raw: Uint8Array | null = src ? (src.bytes ?? (typeof src.text === 'string' ? new TextEncoder().encode(src.text) : null)) : null;
    if (!raw) {
      r.withoutContent += 1;
      index.push({ path: rel, area: inv.area, status: 'no_content' });
      continue;
    }
    if (raw.length > budget.left) {
      r.omittedByLimit += 1;
      index.push({ path: rel, area: inv.area, status: 'omitted_by_limit', bytes: raw.length, originalSha256: inv.sha256 });
      continue;
    }
    let out = raw;
    let handling: 'text_redacted' | 'text_unchanged' | 'text_not_redacted_by_user' | 'binary_not_scanned';
    const txt = strictText(raw);
    if (txt === null) {
      handling = 'binary_not_scanned';
      r.binaryNotScanned += 1;
    } else if (!redact) {
      handling = 'text_not_redacted_by_user';
    } else {
      const red = redactText(txt);
      if (red.total > 0) {
        out = new TextEncoder().encode(red.text);
        handling = 'text_redacted';
        r.redactedTextFiles += 1;
      } else handling = 'text_unchanged';
    }
    counters[inv.area] = (counters[inv.area] ?? 0) + 1;
    const exportedPath = `${inv.area}/${String(counters[inv.area]).padStart(3, '0')}-${safeFileName(rel)}`;
    r.entries[`${ROOT}/${ORIGINALS_DIR}/${folder}/${exportedPath}`] = out;
    budget.left -= out.length;
    r.exported += 1;
    r.bytes += out.length;
    index.push({ path: rel, area: inv.area, status: 'exported', exportedPath, handling, bytes: out.length, sha256: await sha256Hex(out), originalSha256: inv.sha256, originalBytes: raw.length });
  }
  if (index.length === 0) return r;
  const base = `${ROOT}/${ORIGINALS_DIR}/${folder}`;
  r.entries[`${base}/INDICE.json`] = enc(JSON.stringify({ formatVersion: 'claude-handoff-originals/1', note: 'sha256 = copia exportada; originalSha256 = fichero importado sin redactar. Los binarios no se escanean en busca de secretos.', files: index }, null, 2) + '\n');
  const sums = index.filter((e) => e['status'] === 'exported').map((e) => `${e['sha256'] as string}  ${e['exportedPath'] as string}`);
  r.entries[`${base}/SHA256SUMS`] = enc(sums.join('\n') + (sums.length ? '\n' : ''));
  return r;
}

export async function buildLocalExport(parsed: CoworkParseResult, notRead: readonly NotRead[], options: LocalExportOptions = {}): Promise<LocalExport> {
  const redact = options.redact !== false;
  const folder = {
    sensitiveFilename: notRead.filter((n) => n.reason === 'sensitive_filename').length,
    tooLarge: notRead.filter((n) => n.reason === 'too_large').length,
    readError: notRead.filter((n) => n.reason === 'read_error').length,
  };
  const folderCodes: NotRecoveredCode[] = [];
  if (folder.sensitiveFilename > 0) folderCodes.push('files_skipped_sensitive');
  if (folder.tooLarge > 0) folderCodes.push('files_too_large');
  if (folder.readError > 0) folderCodes.push('files_read_error');

  const sessions = [...parsed.sessions].sort((a, b) => (a.sessionId < b.sessionId ? -1 : a.sessionId > b.sessionId ? 1 : 0));
  const entries: Record<string, Uint8Array> = {};
  const prompts: string[] = [];
  const index: { folder: string; files: number; redactions: number; notRecovered: NotRecoveredCode[] }[] = [];
  const allCodes = new Set<NotRecoveredCode>(folderCodes);
  let redactionTotal = 0;
  let withoutTranscript = 0;
  const byPath = new Map<string, ImportedFile>();
  for (const f of options.originals ?? []) byPath.set(normalizePath(f.path).path, f);
  const budget = { left: MAX_ORIGINALS_TOTAL_BYTES };
  const orig = { exported: 0, bytes: 0, redactedTextFiles: 0, binaryNotScanned: 0, omittedByLimit: 0, withoutContent: 0 };

  for (const s of sessions) {
    const parse = s.parsed;
    if (!parse || parse.conversations.length === 0) {
      withoutTranscript += 1;
      continue;
    }
    const codes: NotRecoveredCode[] = [...folderCodes];
    if (s.skippedSensitive.length > 0 && !codes.includes('files_skipped_sensitive')) codes.push('files_skipped_sensitive');
    if (s.unreadSideFiles.length > 0) codes.push('side_files_unread');
    const name = `sesion-${pad(index.length + 1)}`;
    const budgetBefore = budget.left;
    const o = options.originals ? await buildOriginals(s, name, byPath, redact, budget) : null;
    // Con originales aportados, `session_files_not_exported` solo se declara si algo quedo fuera (limite o sin contenido).
    if (s.files.length > 0 && (!o || o.omittedByLimit + o.withoutContent > 0)) codes.push('session_files_not_exported');
    let bundle;
    try {
      bundle = await buildHandoffPackage(parse, { redact, includeContent: true, notRecovered: codes, ...(options.versionSignals ? { versionSignals: options.versionSignals } : {}) });
    } catch (e) {
      if (e instanceof ExportError && e.code === 'no_conversation') {
        budget.left = budgetBefore; // la sesion no se exporta: sus originales no consumen presupuesto
        withoutTranscript += 1;
        continue;
      }
      throw e;
    }
    if (o) {
      Object.assign(entries, o.entries);
      for (const k of Object.keys(orig) as (keyof typeof orig)[]) orig[k] += o[k];
    }
    for (const [path, content] of Object.entries(bundle.files)) entries[`${ROOT}/${name}/${path}`] = enc(content);
    prompts.push(bundle.files['PROMPT_CONTINUACION.txt'] ?? '');
    for (const c of bundle.manifest.notRecovered) allCodes.add(c);
    redactionTotal += bundle.manifest.redaction.total;
    index.push({ folder: name, files: Object.keys(bundle.files).length, redactions: bundle.manifest.redaction.total, notRecovered: bundle.manifest.notRecovered });
  }
  if (withoutTranscript > 0) allCodes.add('sessions_without_transcript');
  if (index.length === 0) throw new LocalExportError('nothing_to_export');

  const orderedCodes = [...allCodes].sort();
  const indexJson = JSON.stringify(
    {
      formatVersion: LOCAL_EXPORT_INDEX_FORMAT,
      redaction: { enabled: redact, total: redactionTotal },
      sessionsDetected: sessions.length,
      sessionsExported: index.length,
      sessionsWithoutTranscript: withoutTranscript,
      unassignedFiles: parsed.unassigned.length,
      folderNotRead: folder,
      originals: orig,
      notRecovered: orderedCodes,
      sessions: index,
    },
    null,
    2,
  );
  entries[`${ROOT}/INDICE.json`] = enc(indexJson + '\n');

  const input: Record<string, [Uint8Array, { mtime: Date; level: 6 }]> = {};
  for (const k of Object.keys(entries).sort()) input[k] = [entries[k] as Uint8Array, { mtime: MTIME, level: 6 }];
  const zip = zipSync(input);
  return {
    zip,
    zipName: LOCAL_EXPORT_ZIP_NAME,
    prompts,
    summary: {
      sessionsDetected: sessions.length,
      sessionsExported: index.length,
      sessionsWithoutTranscript: withoutTranscript,
      unassignedFiles: parsed.unassigned.length,
      folderNotRead: folder,
      files: Object.keys(entries).length,
      originals: orig,
      zipBytes: zip.length,
      zipSha256: await sha256Hex(zip),
      redaction: { enabled: redact, total: redactionTotal },
      notRecovered: orderedCodes,
    },
  };
}

export function describeLocalExport(s: LocalExportSummary): string {
  return [
    `Exportacion local lista: sesiones detectadas=${s.sessionsDetected}, exportadas=${s.sessionsExported}, sin transcript=${s.sessionsWithoutTranscript}.`,
    `Ficheros en el ZIP=${s.files}, bytes=${s.zipBytes}, SHA-256=${s.zipSha256}.`,
    `Originales (subidos y generados) copiados=${s.originals.exported} (${s.originals.bytes} bytes), textos redactados=${s.originals.redactedTextFiles}, binarios SIN escanear=${s.originals.binaryNotScanned}, omitidos por limite=${s.originals.omittedByLimit}, sin contenido=${s.originals.withoutContent}.`,
    `Redaccion de secretos: ${s.redaction.enabled ? `activada (${s.redaction.total} coincidencias)` : 'DESACTIVADA por el usuario'}. Es heuristica: revisa el contenido antes de compartirlo.`,
    `No recuperado (codigos): ${s.notRecovered.length ? s.notRecovered.join(', ') : '(ninguno declarado)'}.`,
  ].join('\n');
}
