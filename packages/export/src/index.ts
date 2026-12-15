/**
 * Fase 2 - Exportador del esquema neutral. Modulo puro y determinista: devuelve ficheros en memoria.
 * Privacidad: el MANIFIESTO solo lleva numeros y codigos cerrados (nunca titulos, ids, textos ni rutas).
 * El CONTENIDO exportado es el producto: se redactan secretos por defecto en la copia, no en la entrada.
 */
import { SCHEMA_VERSION, sha256Hex } from '@claude-handoff/core';
import type { ContentBlock, Conversation, Message, ParseResult, ToolEvent } from '@claude-handoff/core';
import { SECRET_CATEGORIES, createRedactor } from '@claude-handoff/secrets';
import type { RedactionCounts } from '@claude-handoff/secrets';

export const EXPORT_FORMAT = 'claude-handoff-export/1';

/** Lista cerrada de cosas que NO se recuperaron (el manifiesto las declara; nunca se presenta una exportacion parcial como completa). */
export const NOT_RECOVERED_CODES = [
  'attachments_not_downloaded',
  'tool_calls_without_result',
  'active_path_unresolved',
  'blocks_kept_raw_only',
  'records_preserved_unmapped',
  'records_malformed',
  'messages_without_timestamp',
  // Anadidos en 0.3.3: los declara quien llama (carpeta importada / Cowork) mediante `ExportOptions.notRecovered`.
  'session_files_not_exported',
  'side_files_unread',
  'files_skipped_sensitive',
  'files_too_large',
  'files_read_error',
  'sessions_without_transcript',
] as const;
export type NotRecoveredCode = (typeof NOT_RECOVERED_CODES)[number];

export interface ExportOptions {
  /** Redactar secretos en la copia exportada. Por defecto true. */
  redact?: boolean;
  /** Marca de tiempo de generacion opcional. Si se omite, no hay ninguna (salida determinista). */
  generatedAt?: string;
  /**
   * Ficheros adicionales del paquete (p. ej. `CONTINUAR.md`). Entran en `export-manifest.json` y `hashes.sha256`.
   * Rutas relativas, solo `[A-Za-z0-9._-]` y `/`, sin `.`/`..`, sin sobrescribir ficheros propios del exportador.
   * Se redactan en la copia igual que el resto cuando `redact` esta activo.
   */
  extraFiles?: Readonly<Record<string, string>>;
  /** Codigos adicionales de "no recuperado" declarados por quien llama. Solo valores de `NOT_RECOVERED_CODES`. */
  notRecovered?: readonly NotRecoveredCode[];
}

export const MAX_EXTRA_FILES = 2048;
const EXTRA_PATH_RE = /^[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*$/;
const RESERVED_PATHS = new Set([
  'HISTORIAL_COMPLETO.md',
  'HISTORIAL_COMPLETO.txt',
  'conversation/messages.jsonl',
  'conversation/branches.json',
  'conversation/tool-events.jsonl',
  'conversation/source-original.json',
  'export-manifest.json',
  'hashes.sha256',
]);
/** Ruta valida para un fichero adicional (nunca se publica en errores: el codigo es cerrado). */
export function isValidExtraPath(path: string): boolean {
  if (path.length === 0 || path.length > 200 || !EXTRA_PATH_RE.test(path)) return false;
  if (path.split('/').some((seg) => seg === '.' || seg === '..')) return false;
  return !RESERVED_PATHS.has(path);
}

export interface ExportFileInfo {
  path: string;
  bytes: number;
  sha256: string;
}
export interface ExportManifest {
  formatVersion: typeof EXPORT_FORMAT;
  schemaVersion: string;
  generatedAt: string | null;
  surface: Conversation['surface'];
  activePathStatus: Conversation['activePathStatus'];
  counts: {
    messages: number;
    onActivePath: number;
    offActivePath: number;
    pathUnknown: number;
    branchPoints: number;
    toolEvents: number;
    toolEventsUnpaired: number;
    fileRefs: number;
    unknownBlocks: number;
    additionalFiles: number;
    /** Adjuntos cuyo texto extraido se guardo en files/uploads/. */
    uploadsExtractedText: number;
  };
  extraction: { inputRecords: number; mappedRecords: number; preservedRecords: number; malformedRecords: number; warningCodes: Record<string, number> };
  redaction: { enabled: boolean; total: number; byCategory: RedactionCounts };
  notRecovered: NotRecoveredCode[];
  files: ExportFileInfo[];
}
export interface ExportBundle {
  files: Record<string, string>;
  manifest: ExportManifest;
}

export class ExportError extends Error {
  constructor(readonly code: 'no_conversation' | 'invalid_extra_file' | 'invalid_not_recovered_code') {
    super(code);
    this.name = 'ExportError';
  }
}

// ---------------- representacion intermedia (compartida por MD y TXT: no pueden divergir) ----------------
type Part = { label: string; body: string | null; lang?: string };
interface Entry {
  heading: string;
  note: string | null;
  parts: Part[];
}

const short = (id: string): string => (id.length > 8 ? id.slice(0, 8) : id);
const roleLabel = (r: Message['role']): string => ({ user: 'USUARIO', assistant: 'CLAUDE', system: 'SISTEMA', unknown: 'ROL DESCONOCIDO' })[r];

function jsonText(v: unknown): string {
  try {
    return JSON.stringify(v, null, 2) ?? 'null';
  } catch {
    return '[no serializable]';
  }
}
const asText = (v: unknown): string => (typeof v === 'string' ? v : jsonText(v));

function blockParts(b: ContentBlock, red: ReturnType<typeof createRedactor>): Part[] {
  switch (b.type) {
    case 'text':
      return [{ label: 'texto', body: red.text(b.text) }];
    case 'thinking':
      return [{ label: 'razonamiento (thinking)', body: red.text(b.text) }];
    case 'tool_use':
      return [{ label: `herramienta: ${JSON.stringify(red.text(b.name))} (llamada ${short(b.toolUseId)})`, body: red.text(jsonText(red.deep(b.input))), lang: 'json' }];
    case 'tool_result':
      return [{ label: `resultado de herramienta (llamada ${short(b.toolUseId)}, error=${b.isError === null ? 'desconocido' : String(b.isError)})`, body: red.text(asText(red.deep(b.content))) }];
    case 'file_ref':
      return [
        {
          label: `referencia de archivo [${b.origin}]`,
          body: `nombre=${JSON.stringify(b.name === null ? null : red.text(b.name))} mime=${JSON.stringify(b.mimeType)} id=${b.fileId === null ? 'desconocido' : short(b.fileId)}\n${
            UPLOAD_PATHS.has(b)
              ? `TEXTO EXTRAIDO por Claude guardado en ${UPLOAD_PATHS.get(b)} (NO es el archivo original; el original no se descargo).`
              : 'CONTENIDO NO DESCARGADO: este exportador solo registra la referencia (no recuperado).'
          }`,
        },
      ];
    case 'unknown':
      return [{ label: `bloque no modelado (tipo=${JSON.stringify(b.originalType === null ? null : red.text(b.originalType))})`, body: 'Conservado integro en conversation/messages.jsonl y conversation/source-original.json.' }];
  }
}

function messageEntry(m: Message, n: number, red: ReturnType<typeof createRedactor>, tag: string): Entry {
  const parts = m.blocks.flatMap((b) => blockParts(b, red));
  if (parts.length === 0) parts.push({ label: 'sin bloques de contenido', body: null });
  const ts = m.timestamp === null ? 'marca de tiempo desconocida' : m.timestamp;
  return {
    heading: `#${n} ${roleLabel(m.role)} - ${ts} - id ${short(m.id)}${tag ? ` - ${tag}` : ''}`,
    note: m.sidechain ? 'sidechain: mensaje de una cadena lateral.' : m.toolResultOnly ? 'mensaje de usuario que solo transporta resultados de herramientas.' : null,
    parts,
  };
}

function fenceFor(text: string): string {
  let longest = 0;
  for (const m of text.matchAll(/`+/g)) longest = Math.max(longest, m[0].length);
  return '`'.repeat(Math.max(3, longest + 1));
}
function renderMd(e: Entry, level: string): string {
  const out = [`${level} ${e.heading}`, ''];
  if (e.note) out.push(`> ${e.note}`, '');
  for (const p of e.parts) {
    out.push(`**${p.label}**`, '');
    if (p.body !== null) {
      const f = fenceFor(p.body);
      out.push(`${f}${p.lang ?? 'text'}`, p.body, f, '');
    }
  }
  return out.join('\n');
}
function renderTxt(e: Entry): string {
  const out = [`=== ${e.heading} ===`];
  if (e.note) out.push(`(${e.note})`);
  for (const p of e.parts) {
    out.push(`--- ${p.label}`);
    if (p.body !== null) out.push(...p.body.split('\n').map((l) => `    ${l}`));
  }
  out.push('');
  return out.join('\n');
}

const orderBySource = (a: Message, b: Message): number => a.sourceIndex - b.sourceIndex;
const lines = (arr: unknown[]): string => (arr.length ? arr.map((x) => JSON.stringify(x)).join('\n') + '\n' : '');

/** Ruta en el paquete del texto extraido de cada referencia de archivo (rellenado dentro de cada `buildExport`). */
const UPLOAD_PATHS = new WeakMap<object, string>();
const safeUploadName = (n: string | null): string => (n ?? 'sin-nombre').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^\.+/, '_').slice(0, 60) || 'sin-nombre';

export async function buildExport(parse: ParseResult, options: ExportOptions = {}): Promise<ExportBundle> {
  const conv = parse.conversations[0];
  if (!conv) throw new ExportError('no_conversation');
  const redactOn = options.redact !== false;
  const red = createRedactor(redactOn);

  const extraEntries = Object.entries(options.extraFiles ?? {}).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  if (extraEntries.length > MAX_EXTRA_FILES) throw new ExportError('invalid_extra_file');
  for (const [path, content] of extraEntries) if (!isValidExtraPath(path) || typeof content !== 'string') throw new ExportError('invalid_extra_file');
  const callerCodes = options.notRecovered ?? [];
  for (const c of callerCodes) if (!(NOT_RECOVERED_CODES as readonly string[]).includes(c)) throw new ExportError('invalid_not_recovered_code');

  const resolved = conv.activePathStatus === 'resolved';
  const byId = new Map(conv.messages.map((m) => [m.id, m] as const));
  const activeIds = new Set(conv.activePath);
  const activeMsgs = resolved ? conv.activePath.map((id) => byId.get(id)).filter((m): m is Message => m !== undefined) : [];
  const otherMsgs = (resolved ? conv.messages.filter((m) => !activeIds.has(m.id)) : conv.messages).slice().sort(orderBySource);

  const uploadFiles: Record<string, string> = {};
  let uploadN = 0;
  for (const m of conv.messages) {
    for (const b of m.blocks) {
      if (b.type !== 'file_ref' || typeof b.content !== 'string') continue;
      uploadN += 1;
      const path = `files/uploads/${String(uploadN).padStart(3, '0')}-${safeUploadName(b.name === null ? null : red.text(b.name))}.txt`;
      uploadFiles[path] = red.text(b.content);
      UPLOAD_PATHS.set(b, path);
    }
  }

  const unpaired: ToolEvent[] = parse.toolEvents.filter((t) => !t.paired);
  const fileRefs = conv.messages.reduce((n, m) => n + m.blocks.filter((b) => b.type === 'file_ref').length, 0);
  const unknownBlocks = conv.messages.reduce((n, m) => n + m.blocks.filter((b) => b.type === 'unknown').length, 0);
  const noTimestamp = conv.messages.filter((m) => m.timestamp === null).length;

  // ---- entradas legibles ----
  const activeEntries = activeMsgs.map((m, i) => messageEntry(m, i + 1, red, ''));
  const otherEntries = otherMsgs.map((m, i) => messageEntry(m, i + 1, red, resolved ? 'FUERA de la rama activa' : 'orden de la fuente'));
  const unpairedEntries: Entry[] = unpaired.map((t, i) => ({
    heading: `Herramienta sin resultado #${i + 1}: ${JSON.stringify(red.text(t.name))} (llamada ${short(t.id)})`,
    note: 'No se recupero ningun resultado para esta llamada. No se infiere uno.',
    parts: [{ label: 'entrada', body: red.text(jsonText(red.deep(t.input))), lang: 'json' }],
  }));
  const pathLine = resolved
    ? `Rama activa RESUELTA (${activeMsgs.length} de ${conv.messages.length} mensajes). Certeza: ${conv.activePathEvidence.certainty}; metodo: ${conv.activePathEvidence.method}.`
    : `Rama activa NO RESUELTA (${conv.activePathStatus}). Certeza: ${conv.activePathEvidence.certainty}${conv.activePathEvidence.note ? `; ${conv.activePathEvidence.note}` : ''}. Se listan TODOS los mensajes en el orden de la fuente: no se puede afirmar cual es la rama que el usuario veia.`;
  const forks = conv.branchPoints.map((b) => `- bifurcacion en ${b.parentId === null ? 'la RAIZ' : `el mensaje ${short(b.parentId)}`}: ${b.childIds.length} hijos (${b.childIds.map(short).join(', ')}); hijo activo: ${b.activeChildId === null ? 'desconocido' : short(b.activeChildId)}`);
  const warnLines = parse.report.warnings.map((w) => `- [${w.severity}] ${w.code}: ${red.text(w.message)}`);

  const meta = [
    `Superficie: ${conv.surface}`,
    `Titulo: ${conv.title === null ? 'desconocido' : JSON.stringify(red.text(conv.title))}`,
    `Modelo: ${conv.model === null ? 'desconocido' : JSON.stringify(red.text(conv.model))}`,
    `Creada: ${conv.createdAt ?? 'desconocido'} - Actualizada: ${conv.updatedAt ?? 'desconocido'}`,
    `Esquema neutral: ${SCHEMA_VERSION}; formato de exportacion: ${EXPORT_FORMAT}`,
    redactOn ? 'Redaccion de secretos: ACTIVADA en esta copia (el original no se ha modificado). No garantiza encontrar todos los secretos: revisa antes de compartir.' : 'Redaccion de secretos: DESACTIVADA. Revisa el contenido antes de compartirlo.',
  ];

  // ---- Markdown ----
  const md: string[] = ['# Historial completo', '', ...meta.map((l) => `- ${l}`), '', '## Estado de la extraccion', '', pathLine, ''];
  if (forks.length) md.push(...forks, '');
  if (warnLines.length) md.push('### Avisos de la extraccion', '', ...warnLines, '');
  md.push(resolved ? '## Transcripcion de la rama activa' : '## Mensajes (orden de la fuente; rama activa no resuelta)', '');
  if (resolved) for (const e of activeEntries) md.push(renderMd(e, '###'));
  else for (const e of otherEntries) md.push(renderMd(e, '###'));
  if (resolved) {
    md.push('## Mensajes fuera de la rama activa (conservados; no forman parte de la conversacion activa)', '');
    if (otherEntries.length === 0) md.push('Ninguno.', '');
    for (const e of otherEntries) md.push(renderMd(e, '###'));
  }
  if (unpairedEntries.length) {
    md.push('## Llamadas a herramientas sin resultado recuperado', '');
    for (const e of unpairedEntries) md.push(renderMd(e, '###'));
  }
  // ---- TXT ----
  const txt: string[] = ['HISTORIAL COMPLETO', '', ...meta, '', 'ESTADO DE LA EXTRACCION', pathLine, ...forks, ...(warnLines.length ? ['AVISOS:', ...warnLines] : []), ''];
  txt.push(resolved ? 'TRANSCRIPCION DE LA RAMA ACTIVA' : 'MENSAJES (orden de la fuente; rama activa no resuelta)', '');
  for (const e of resolved ? activeEntries : otherEntries) txt.push(renderTxt(e));
  if (resolved) {
    txt.push('MENSAJES FUERA DE LA RAMA ACTIVA (conservados)', '', ...(otherEntries.length ? [] : ['Ninguno.', '']));
    for (const e of otherEntries) txt.push(renderTxt(e));
  }
  if (unpairedEntries.length) {
    txt.push('LLAMADAS A HERRAMIENTAS SIN RESULTADO RECUPERADO', '');
    for (const e of unpairedEntries) txt.push(renderTxt(e));
  }

  // ---- ficheros estructurados ----
  const messagesJsonl = lines(
    conv.messages.map((m) => ({
      id: m.id, parentId: m.parentId, role: m.role, timestamp: m.timestamp, sourceIndex: m.sourceIndex, onActivePath: m.onActivePath,
      toolResultOnly: m.toolResultOnly, sidechain: m.sidechain, evidence: m.evidence, blocks: red.deep(m.blocks.map((b) => (b.type === 'unknown' || b.type === 'file_ref' ? { ...b, raw: undefined } : b))),
    })),
  );
  const branches = jsonText({
    activePathStatus: conv.activePathStatus, activeLeafId: conv.activeLeafId, activePath: conv.activePath, activePathEvidence: conv.activePathEvidence, branchPoints: conv.branchPoints,
  });
  const toolEventsJsonl = lines(parse.toolEvents.map((t) => red.deep({ id: t.id, name: t.name, input: t.input, callMessageId: t.callMessageId, resultMessageId: t.resultMessageId, result: t.result, paired: t.paired, timestamp: t.timestamp, onActivePath: t.onActivePath, evidence: t.evidence })));
  const sourceOriginal = jsonText({ envelope: red.deep(conv.rawEnvelope), messages: conv.messages.map((m) => ({ id: m.id, raw: red.deep(m.raw) })), preserved: red.deep(parse.preserved) });

  const files: Record<string, string> = {
    'HISTORIAL_COMPLETO.md': md.join('\n').replace(/\n{3,}/g, '\n\n') + '\n',
    'HISTORIAL_COMPLETO.txt': txt.join('\n') + '\n',
    'conversation/messages.jsonl': messagesJsonl,
    'conversation/branches.json': branches + '\n',
    'conversation/tool-events.jsonl': toolEventsJsonl,
    'conversation/source-original.json': sourceOriginal + '\n',
  };
  for (const [path, content] of extraEntries) files[path] = red.text(content);
  for (const [path, content] of Object.entries(uploadFiles)) files[path] = content;

  const notRecovered: NotRecoveredCode[] = [];
  if (fileRefs > 0) notRecovered.push('attachments_not_downloaded');
  if (unpaired.length > 0) notRecovered.push('tool_calls_without_result');
  if (!resolved) notRecovered.push('active_path_unresolved');
  if (unknownBlocks > 0) notRecovered.push('blocks_kept_raw_only');
  if (parse.report.preservedRecords > 0) notRecovered.push('records_preserved_unmapped');
  if (parse.report.malformedRecords > 0) notRecovered.push('records_malformed');
  if (noTimestamp > 0) notRecovered.push('messages_without_timestamp');

  for (const c of callerCodes) if (!notRecovered.includes(c)) notRecovered.push(c);
  notRecovered.sort((a, b) => NOT_RECOVERED_CODES.indexOf(a) - NOT_RECOVERED_CODES.indexOf(b)); // orden canonico: salida determinista

  const warningCodes: Record<string, number> = {};
  for (const w of parse.report.warnings) warningCodes[w.code] = (warningCodes[w.code] ?? 0) + 1;

  const info = async (path: string): Promise<ExportFileInfo> => {
    const content = files[path] ?? '';
    return { path, bytes: new TextEncoder().encode(content).length, sha256: await sha256Hex(content) };
  };
  const contentFiles = await Promise.all(Object.keys(files).sort().map(info));

  const onActive = conv.messages.filter((m) => m.onActivePath === true).length;
  const offActive = conv.messages.filter((m) => m.onActivePath === false).length;
  const byCategory: RedactionCounts = {};
  const rc = red.counts();
  for (const c of SECRET_CATEGORIES) if (rc[c]) byCategory[c] = rc[c];

  const manifest: ExportManifest = {
    formatVersion: EXPORT_FORMAT,
    schemaVersion: SCHEMA_VERSION,
    generatedAt: options.generatedAt ?? null,
    surface: conv.surface,
    activePathStatus: conv.activePathStatus,
    counts: {
      messages: conv.messages.length, onActivePath: onActive, offActivePath: offActive, pathUnknown: conv.messages.length - onActive - offActive,
      branchPoints: conv.branchPoints.length, toolEvents: parse.toolEvents.length, toolEventsUnpaired: unpaired.length, fileRefs, uploadsExtractedText: uploadN, unknownBlocks, additionalFiles: extraEntries.length,
    },
    extraction: { inputRecords: parse.report.inputRecords, mappedRecords: parse.report.mappedRecords, preservedRecords: parse.report.preservedRecords, malformedRecords: parse.report.malformedRecords, warningCodes },
    redaction: { enabled: redactOn, total: red.total(), byCategory },
    notRecovered,
    files: contentFiles,
  };
  files['export-manifest.json'] = jsonText(manifest) + '\n';
  const all = [...contentFiles, await info('export-manifest.json')].sort((a, b) => (a.path < b.path ? -1 : 1));
  files['hashes.sha256'] = all.map((f) => `${f.sha256}  ${f.path}`).join('\n') + '\n';
  return { files, manifest };
}

/**
 * Comprueba `hashes.sha256` contra el contenido de los ficheros del paquete (integridad).
 * `unlisted`: ficheros presentes en el paquete que `hashes.sha256` no cubre (no pueden pasar inadvertidos).
 */
export async function verifyHashes(files: Record<string, string>): Promise<{ ok: boolean; mismatches: string[]; missing: string[]; unlisted: string[] }> {
  const mismatches: string[] = [];
  const missing: string[] = [];
  const listed = new Set<string>(['hashes.sha256']);
  for (const line of (files['hashes.sha256'] ?? '').split('\n')) {
    if (!line) continue;
    const i = line.indexOf('  ');
    const hash = line.slice(0, i);
    const path = line.slice(i + 2);
    listed.add(path);
    const content = files[path];
    if (content === undefined) missing.push(path);
    else if ((await sha256Hex(content)) !== hash) mismatches.push(path);
  }
  const unlisted = Object.keys(files).filter((p) => !listed.has(p)).sort();
  return { ok: mismatches.length === 0 && missing.length === 0 && unlisted.length === 0 && files['hashes.sha256'] !== undefined, mismatches, missing, unlisted };
}
