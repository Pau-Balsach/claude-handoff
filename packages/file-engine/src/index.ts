import { byteLength, evidence, isRecord, normalizePath, sha256Hex, str, warn } from '@claude-handoff/core';
import type { Evidence, ToolEvent, Warning } from '@claude-handoff/core';

export const ADAPTER_ID = 'file-engine';

export type FileOperation = 'write' | 'edit' | 'multi_edit' | 'heredoc_write' | 'heredoc_append';

/**
 * complete       contenido reconstruido y verificable por replay.
 * unconfirmed    la herramienta no devolvio resultado (o el Bash fallo): puede haberse aplicado o no.
 * content_unknown la operacion existe pero no se puede calcular el contenido (base desconocida/cadena rota).
 * replay_failed  la herramienta dijo OK pero nuestro replay no coincide (old_string ausente/ambiguo).
 * tool_error     la herramienta reporto error: la operacion NO se aplico (se conserva el intento).
 */
export type VersionState = 'complete' | 'unconfirmed' | 'content_unknown' | 'replay_failed' | 'tool_error';

export interface EditSpec {
  oldString: string;
  newString: string;
  replaceAll: boolean;
}

export interface FileVersion {
  versionId: string;
  pathOriginal: string;
  path: string;
  pathKey: string;
  /** Orden dentro de este fichero (1, 2, 3...). */
  seq: number;
  operation: FileOperation;
  state: VersionState;
  /** Si la operacion modifico el estado del fichero segun nuestro modelo. */
  applied: boolean;
  content: string | null;
  sha256: string | null;
  bytes: number | null;
  baseVersionId: string | null;
  sourceEventId: string;
  sourceMessageId: string | null;
  timestamp: string | null;
  onActivePath: boolean | null;
  edits: EditSpec[];
  evidence: Evidence[];
  notes: string[];
}

export type OpaqueKind = 'delete' | 'move' | 'copy' | 'inplace_edit' | 'redirect_write' | 'tee_write' | 'vcs_mutation';

export interface OpaqueMutation {
  eventId: string;
  kind: OpaqueKind;
  command: string;
  /** Rutas extraidas de forma heuristica (INFERIDAS). */
  paths: string[];
  evidence: Evidence;
}

export interface PossibleDeletion {
  eventId: string;
  command: string;
  evidence: Evidence;
}

export interface FileTimeline {
  pathKey: string;
  displayPath: string;
  versions: FileVersion[];
  possibleDeletions: PossibleDeletion[];
}

export interface OffPathEvent {
  eventId: string;
  tool: string;
  path: string | null;
  note: string;
}

export interface FileEngineResult {
  timelines: FileTimeline[];
  opaqueMutations: OpaqueMutation[];
  /** Eventos de ramas NO activas: se conservan pero no se reproducen sobre el estado activo. */
  offPathEvents: OffPathEvent[];
  warnings: Warning[];
  stats: {
    eventsSeen: number;
    versions: number;
    byState: Record<string, number>;
    opaqueMutations: number;
    offPathEvents: number;
  };
}

export interface FileEngineOptions {
  /** Directorio de trabajo para resolver rutas relativas (INFERIDO si se usa). */
  cwd?: string | null;
}

interface PathState {
  displayPath: string;
  content: string | null;
  chainBroken: boolean;
  lastVersionId: string | null;
  versions: FileVersion[];
  possibleDeletions: PossibleDeletion[];
}

const WRITE_TOOLS = new Set(['write', 'create_file']);
const EDIT_TOOLS = new Set(['edit', 'str_replace']);
const MULTI_TOOLS = new Set(['multiedit']);
const BASH_TOOLS = new Set(['bash', 'bash_tool']);

function countOccurrences(hay: string, needle: string): number {
  if (needle === '') return 0;
  return hay.split(needle).length - 1;
}

function applyEdit(base: string, e: EditSpec): { ok: true; content: string } | { ok: false; reason: string } {
  if (e.oldString === '') return { ok: false, reason: 'old_string vacio' };
  const n = countOccurrences(base, e.oldString);
  if (n === 0) return { ok: false, reason: 'old_string no aparece en la base reconstruida' };
  if (e.replaceAll) return { ok: true, content: base.split(e.oldString).join(e.newString) };
  if (n > 1) return { ok: false, reason: `old_string aparece ${n} veces y replace_all no esta activo` };
  const i = base.indexOf(e.oldString);
  return { ok: true, content: base.slice(0, i) + e.newString + base.slice(i + e.oldString.length) };
}

// ---------------- Heredocs ----------------

interface Heredoc {
  path: string;
  append: boolean;
  delimiter: string;
  quotedDelimiter: boolean;
  body: string | null; // null si no esta terminado
  start: number;
  end: number;
}

const PATH_TOKEN = `("[^"]+"|'[^']+'|[^\\s;&|<>]+)`;
const HEREDOC_A = new RegExp(`cat\\s*(>>?)\\s*${PATH_TOKEN}\\s*<<(-?)\\s*(['"]?)([A-Za-z_][A-Za-z0-9_]*)\\4`, 'g');
const HEREDOC_B = new RegExp(`cat\\s*<<(-?)\\s*(['"]?)([A-Za-z_][A-Za-z0-9_]*)\\2\\s*(>>?)\\s*${PATH_TOKEN}`, 'g');

function unquote(t: string): string {
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) return t.slice(1, -1);
  return t;
}

export function extractHeredocs(command: string): Heredoc[] {
  type Raw = { index: number; matchEnd: number; path: string; append: boolean; dash: boolean; quoted: boolean; delim: string };
  const raws: Raw[] = [];
  for (const m of command.matchAll(HEREDOC_A)) {
    raws.push({ index: m.index ?? 0, matchEnd: (m.index ?? 0) + m[0].length, append: m[1] === '>>', path: unquote(m[2] as string), dash: m[3] === '-', quoted: (m[4] as string) !== '', delim: m[5] as string });
  }
  for (const m of command.matchAll(HEREDOC_B)) {
    raws.push({ index: m.index ?? 0, matchEnd: (m.index ?? 0) + m[0].length, dash: m[1] === '-', quoted: (m[2] as string) !== '', delim: m[3] as string, append: m[4] === '>>', path: unquote(m[5] as string) });
  }
  raws.sort((a, b) => a.index - b.index);

  const out: Heredoc[] = [];
  let cursor = 0;
  for (const r of raws) {
    if (r.index < cursor) continue; // dentro del cuerpo de otro heredoc
    const nl = command.indexOf('\n', r.matchEnd);
    if (nl < 0) {
      out.push({ path: r.path, append: r.append, delimiter: r.delim, quotedDelimiter: r.quoted, body: null, start: r.index, end: command.length });
      cursor = command.length;
      continue;
    }
    const lines = command.slice(nl + 1).split('\n');
    const bodyLines: string[] = [];
    let consumed = 0;
    let terminated = false;
    for (const line of lines) {
      consumed += line.length + 1;
      const cmp = r.dash ? line.replace(/^\t+/, '') : line;
      if (cmp === r.delim) {
        terminated = true;
        break;
      }
      bodyLines.push(r.dash ? line.replace(/^\t+/, '') : line);
    }
    const end = Math.min(command.length, nl + 1 + consumed);
    out.push({
      path: r.path,
      append: r.append,
      delimiter: r.delim,
      quotedDelimiter: r.quoted,
      body: terminated ? bodyLines.map((l) => `${l}\n`).join('') : null,
      start: r.index,
      end,
    });
    cursor = end;
  }
  return out;
}

// ---------------- Mutaciones opacas ----------------

function stripHeredocBodies(command: string, docs: Heredoc[]): string {
  let out = '';
  let pos = 0;
  for (const d of docs) {
    // Conserva la linea de inicio, elimina el cuerpo.
    const nl = command.indexOf('\n', d.start);
    out += command.slice(pos, nl < 0 ? command.length : nl + 1);
    pos = d.end;
  }
  return out + command.slice(pos);
}

function tokensOf(segment: string): string[] {
  const toks = segment.match(/"[^"]*"|'[^']*'|[^\s]+/g) ?? [];
  return toks.map(unquote);
}

export function detectOpaqueMutations(command: string, eventId: string, adapterEvidence: Evidence): OpaqueMutation[] {
  const docs = extractHeredocs(command);
  const stripped = stripHeredocBodies(command, docs);
  const heredocTargets = new Set(docs.map((d) => d.path));
  const out: OpaqueMutation[] = [];
  const mk = (kind: OpaqueKind, paths: string[]): OpaqueMutation => ({
    eventId,
    kind,
    command,
    paths,
    evidence: { ...adapterEvidence, certainty: 'inferred', method: `heuristica de shell: ${kind}` },
  });

  for (const rawSeg of stripped.split(/&&|\|\||;|\n|\|/)) {
    const seg = rawSeg.trim();
    if (!seg) continue;
    const toks = tokensOf(seg);
    // Salta prefijos como sudo o env VAR=..
    let i = 0;
    while (i < toks.length && (toks[i] === 'sudo' || /^[A-Za-z_][A-Za-z0-9_]*=/.test(toks[i] as string))) i++;
    const cmd = toks[i];
    const args = toks.slice(i + 1);
    const nonFlags = args.filter((a) => !a.startsWith('-'));
    if (!cmd) continue;
    if (cmd === 'rm' || cmd === 'rmdir' || cmd === 'unlink') out.push(mk('delete', nonFlags));
    else if (cmd === 'mv') out.push(mk('move', nonFlags));
    else if (cmd === 'cp') out.push(mk('copy', nonFlags));
    else if (cmd === 'sed' && args.some((a) => a === '-i' || a.startsWith('-i') || a === '--in-place')) out.push(mk('inplace_edit', nonFlags.slice(1)));
    else if (cmd === 'tee') out.push(mk('tee_write', nonFlags));
    else if (cmd === 'git' && ['checkout', 'restore', 'reset', 'clean', 'stash', 'apply', 'merge', 'rebase', 'pull', 'switch', 'cherry-pick', 'revert'].includes(args[0] ?? '')) out.push(mk('vcs_mutation', []));

    // Redirecciones simples a fichero (ignora 2>&1, >&2, /dev/null)
    for (const m of seg.matchAll(/(?<![0-9&<])>>?\s*(?!&)("[^"]+"|'[^']+'|[^\s;&|<>]+)/g)) {
      const target = unquote(m[1] as string);
      if (target === '/dev/null' || heredocTargets.has(target)) continue;
      out.push(mk('redirect_write', [target]));
    }
  }
  return out;
}

// ---------------- Artefactos de claude.ai (herramienta `artifacts`) ----------------

const ARTIFACT_EXT: Record<string, string> = {
  'text/markdown': '.md',
  'text/html': '.html',
  'image/svg+xml': '.svg',
  'application/vnd.ant.react': '.jsx',
  'application/vnd.ant.mermaid': '.mermaid',
};

/** Traduce una llamada `artifacts` a escritura/edicion sobre una ruta LOGICA estable por id. null = no interpretable. */
function translateArtifact(input: Record<string, unknown> | null, paths: Map<string, string>): { name: string; input: Record<string, unknown> } | null {
  const id = input ? str(input['id']) : null;
  const command = input ? str(input['command']) : null;
  if (!input || !id || (command !== 'create' && command !== 'rewrite' && command !== 'update')) return null;
  let path = paths.get(id);
  if (!path) {
    const ext = ARTIFACT_EXT[str(input['type']) ?? ''] ?? '';
    const safe = id.replace(/[^A-Za-z0-9._-]+/g, '_');
    path = `/claude-artifacts/${safe}${ext}`;
    for (let n = 2; [...paths.values()].includes(path); n++) path = `/claude-artifacts/${safe}-${n}${ext}`;
    paths.set(id, path);
  }
  return command === 'update'
    ? { name: 'str_replace', input: { path, old_str: input['old_str'], new_str: input['new_str'] } }
    : { name: 'create_file', input: { path, content: input['content'] } };
}

// ---------------- Herramienta `Artifact` (publish / edit sobre un fichero ya creado) ----------------

const cleanUrl = (u: string): string => u.replace(/[.,;:)\]}>"'`*\/]+$/, '');

function resultText(c: unknown): string {
  if (typeof c === 'string') return c;
  if (Array.isArray(c)) return c.map(resultText).join('\n');
  return isRecord(c) ? resultText(c['text'] ?? c['content'] ?? '') : '';
}

// ---------------- Motor ----------------

export async function reconstructFiles(events: ToolEvent[], options: FileEngineOptions = {}): Promise<FileEngineResult> {
  const warnings: Warning[] = [];
  const states = new Map<string, PathState>();
  const order: string[] = [];
  const opaque: OpaqueMutation[] = [];
  const offPath: OffPathEvent[] = [];
  const byState: Record<string, number> = {};
  let versionCount = 0;
  const cwd = options.cwd ?? null;

  const stateFor = (original: string): { st: PathState; norm: ReturnType<typeof normalizePath> } => {
    const norm = normalizePath(original, cwd);
    let st = states.get(norm.key);
    if (!st) {
      st = { displayPath: norm.path, content: null, chainBroken: false, lastVersionId: null, versions: [], possibleDeletions: [] };
      states.set(norm.key, st);
      order.push(norm.key);
    }
    return { st, norm };
  };

  const addVersion = async (
    st: PathState,
    norm: ReturnType<typeof normalizePath>,
    ev: ToolEvent,
    v: Omit<FileVersion, 'versionId' | 'path' | 'pathKey' | 'seq' | 'sha256' | 'bytes' | 'baseVersionId' | 'sourceEventId' | 'sourceMessageId' | 'timestamp' | 'onActivePath' | 'pathOriginal'> & { pathOriginal: string },
  ): Promise<FileVersion> => {
    const seq = st.versions.length + 1;
    const sha = v.content === null ? null : await sha256Hex(v.content);
    const version: FileVersion = {
      ...v,
      versionId: `${norm.key}#${seq}`,
      path: norm.path,
      pathKey: norm.key,
      seq,
      sha256: sha,
      bytes: v.content === null ? null : byteLength(v.content),
      baseVersionId: st.lastVersionId,
      sourceEventId: ev.id,
      sourceMessageId: ev.callMessageId,
      timestamp: ev.timestamp,
      onActivePath: ev.onActivePath,
    };
    st.versions.push(version);
    st.lastVersionId = version.versionId;
    versionCount++;
    byState[version.state] = (byState[version.state] ?? 0) + 1;
    return version;
  };

  const evid = (ev: ToolEvent, certainty: Evidence['certainty'], method: string, note?: string): Evidence =>
    evidence(certainty, method, { adapter: ADAPTER_ID, recordId: ev.id }, note);

  const resolutionNote = (norm: ReturnType<typeof normalizePath>): string[] =>
    norm.resolvedAgainstCwd
      ? ['Ruta relativa resuelta contra cwd (INFERIDO).']
      : norm.wasRelative
        ? ['Ruta relativa sin cwd conocido: no se puede garantizar que sea el mismo fichero que otra ruta equivalente.']
        : [];

  const artifactPaths = new Map<string, string>();
  const docPaths = new Map<string, string>(); // id del documento (minted) -> ruta logica
  const docContent = new Map<string, string>(); // ruta logica -> ultimo contenido conocido
  /** URL publicada -> ruta del fichero fuente (herramienta `Artifact`). */
  const publishedUrls = new Map<string, string>();

  for (const ev of events) {
    let name = ev.name.toLowerCase();
    let input = isRecord(ev.input) ? ev.input : null;

    // Ramas no activas: se conservan, no se reproducen.
    if (ev.onActivePath === false) {
      const p = input ? str(input['file_path']) ?? str(input['path']) ?? (name === 'artifacts' ? str(input['id']) : null) : null;
      offPath.push({ eventId: ev.id, tool: ev.name, path: p, note: 'Evento de una rama no activa: conservado, no reproducido.' });
      continue;
    }

    const failed = ev.result?.isError === true;
    const noResult = ev.result === null;

    if (name === 'artifacts') {
      const t = translateArtifact(input, artifactPaths);
      if (!t) {
        warnings.push(warn('bad_tool_input', `Artefacto ${ev.id} sin id o comando reconocido: queda solo en el historial.`, 'warn', { adapter: ADAPTER_ID, recordId: ev.id }));
        continue;
      }
      ({ name, input } = t);
    }

    // Claude Docs (docs editables de claude.ai): el texto del documento viaja en la llamada. `batch` con `container.create.doc.markdown`
    // crea el documento; `update` con una operacion `insert` al final (markdown inline) lo amplia. Se traduce a escrituras completas.
    const docsMatch = /claude[ _]docs[:_]+(batch|update)$/.exec(name);
    if (docsMatch && input) {
      const container = isRecord(input['container']) ? input['container'] : null;
      if (docsMatch[1] === 'batch') {
        const create = container && isRecord(container['create']) ? container['create'] : null;
        const doc = create && isRecord(create['doc']) ? create['doc'] : null;
        const md = doc ? str(doc['markdown']) : null;
        if (!create || md === null) continue; // otras operaciones de Docs: solo quedan en el historial
        const title = str(create['name']) ?? 'documento';
        const safe = title.replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60) || 'documento';
        let path = `/claude-docs/${safe}.md`;
        for (let n = 2; [...docPaths.values()].includes(path); n++) path = `/claude-docs/${safe}-${n}.md`;
        const minted = /"minted"\s*:\s*"([^"]+)"/.exec(resultText(ev.result?.content))?.[1] ?? ev.id;
        docPaths.set(minted, path);
        docContent.set(path, md);
        name = 'create_file';
        input = { path, content: md };
      } else {
        const id = container ? str(container['id']) : null;
        const path = id ? docPaths.get(id) : undefined;
        const payload = isRecord(input['payload']) ? input['payload'] : null;
        const ops = payload && Array.isArray(payload['ops']) ? payload['ops'].filter(isRecord) : [];
        const op = ops.length === 1 ? ops[0] : null;
        const from = op && isRecord(op['source']) && isRecord(op['source']['from']) ? op['source']['from'] : null;
        const target = op && isRecord(op['target']) ? op['target'] : null;
        const add = from ? str(from['content']) : null;
        if (!path || !op || op['op'] !== 'insert' || op['side'] !== 'end' || !target || target['kind'] !== 'root' || add === null || docContent.get(path) === undefined) {
          warnings.push(warn('bad_tool_input', `Actualizacion de Docs ${ev.id}: operacion no reconstruible, queda solo en el historial.`, 'warn', { adapter: ADAPTER_ID, recordId: ev.id }));
          continue;
        }
        const next = `${docContent.get(path)}\n\n${add}`;
        docContent.set(path, next);
        name = 'create_file';
        input = { path, content: next };
      }
    }

    if (name === 'artifact') {
      const action = input ? str(input['action']) ?? 'publish' : null;
      const rawUrl = input ? str(input['url']) : null;
      const filePath = input ? str(input['file_path']) : null;
      if (action === 'publish') {
        // Publicar no cambia el contenido: solo enlaza la URL con el fichero.
        if (!failed && filePath) {
          const found = /\bat\s+(https?:\/\/\S+)/.exec(resultText(ev.result?.content))?.[1] ?? rawUrl;
          if (found) publishedUrls.set(cleanUrl(found), filePath);
        }
        continue;
      }
      if (action !== 'edit' || !input || !Array.isArray(input['edits'])) continue; // lecturas, listados...
      const url = rawUrl ? cleanUrl(rawUrl) : null;
      let path = filePath ?? (url ? publishedUrls.get(url) : undefined);
      if (!path) {
        path = `/claude-artifacts/sin-origen-${(url?.split('/').pop() ?? ev.id).replace(/[^A-Za-z0-9._-]+/g, '_')}`;
        if (url) publishedUrls.set(url, path);
        warnings.push(warn('artifact_unknown_source', `Edicion ${ev.id} de un artefacto sin publicacion previa conocida: contenido no reconstruible.`, 'warn', { adapter: ADAPTER_ID, recordId: ev.id }));
      }
      name = 'multiedit';
      input = {
        path,
        edits: (input['edits'] as unknown[]).filter(isRecord).map((e) => ({ old_string: e['old_str'], new_string: e['new_str'], replace_all: e['replace_all'] })),
      };
    }

    if (WRITE_TOOLS.has(name) || EDIT_TOOLS.has(name) || MULTI_TOOLS.has(name)) {
      const pathOriginal = input ? str(input['file_path']) ?? str(input['path']) : null;
      if (!input || !pathOriginal) {
        warnings.push(warn('bad_tool_input', `Herramienta ${ev.name} (${ev.id}) sin ruta de fichero legible.`, 'warn', { adapter: ADAPTER_ID, recordId: ev.id }));
        continue;
      }
      const { st, norm } = stateFor(pathOriginal);
      const notes = resolutionNote(norm);
      const baseEvidence: Evidence[] = [];

      if (WRITE_TOOLS.has(name)) {
        const content = str(input['content']) ?? str(input['file_text']);
        if (content === null) {
          warnings.push(warn('bad_tool_input', `Escritura ${ev.id} sin contenido legible.`, 'warn', { adapter: ADAPTER_ID, recordId: ev.id }));
          continue;
        }
        const state: VersionState = failed ? 'tool_error' : noResult ? 'unconfirmed' : 'complete';
        baseEvidence.push(evid(ev, state === 'complete' ? 'confirmed' : 'inferred', `${ev.name}: contenido literal de la llamada`, state === 'unconfirmed' ? 'Sin resultado: puede no haberse escrito.' : undefined));
        const applied = !failed;
        await addVersion(st, norm, ev, { pathOriginal, operation: 'write', state, applied, content, edits: [], evidence: baseEvidence, notes });
        if (applied) {
          st.content = content;
          st.chainBroken = false;
        }
        continue;
      }

      // Ediciones
      let edits: EditSpec[] = [];
      if (MULTI_TOOLS.has(name)) {
        const arr = Array.isArray(input['edits']) ? (input['edits'] as unknown[]) : [];
        edits = arr.filter(isRecord).map((e) => ({ oldString: str(e['old_string']) ?? '', newString: str(e['new_string']) ?? '', replaceAll: e['replace_all'] === true }));
      } else {
        edits = [{ oldString: str(input['old_string']) ?? str(input['old_str']) ?? '', newString: str(input['new_string']) ?? str(input['new_str']) ?? '', replaceAll: input['replace_all'] === true }];
      }
      const operation: FileOperation = MULTI_TOOLS.has(name) ? 'multi_edit' : 'edit';

      if (failed) {
        baseEvidence.push(evid(ev, 'confirmed', `${ev.name}: la herramienta reporto error`, 'La edicion NO se aplico.'));
        await addVersion(st, norm, ev, { pathOriginal, operation, state: 'tool_error', applied: false, content: null, edits, evidence: baseEvidence, notes });
        continue;
      }

      if (st.content === null || st.chainBroken) {
        const why = st.chainBroken ? 'cadena rota por un replay fallido anterior' : 'base desconocida (no hay escritura completa previa en la fuente)';
        baseEvidence.push(evid(ev, 'unknown', `${ev.name}: edicion aplicada sobre contenido desconocido`, why));
        await addVersion(st, norm, ev, { pathOriginal, operation, state: 'content_unknown', applied: true, content: null, edits, evidence: baseEvidence, notes: [...notes, `Contenido no reconstruible: ${why}.`] });
        continue;
      }

      let working = st.content;
      let failure: string | null = null;
      for (const e of edits) {
        const r = applyEdit(working, e);
        if (!r.ok) {
          failure = r.reason;
          break;
        }
        working = r.content;
      }
      if (failure !== null) {
        baseEvidence.push(evid(ev, 'unknown', `${ev.name}: replay discrepa de la herramienta`, failure));
        warnings.push(warn('replay_mismatch', `La herramienta ${ev.name} (${ev.id}) no reporto error pero el replay falla: ${failure}.`, 'warn', { adapter: ADAPTER_ID, recordId: ev.id }));
        await addVersion(st, norm, ev, { pathOriginal, operation, state: 'replay_failed', applied: true, content: null, edits, evidence: baseEvidence, notes: [...notes, `Replay fallido: ${failure}.`] });
        st.chainBroken = true;
        continue;
      }
      const state: VersionState = noResult ? 'unconfirmed' : 'complete';
      baseEvidence.push(evid(ev, state === 'complete' ? 'confirmed' : 'inferred', `${ev.name}: replay sobre version anterior`, noResult ? 'Sin resultado de la herramienta.' : undefined));
      await addVersion(st, norm, ev, { pathOriginal, operation, state, applied: true, content: working, edits, evidence: baseEvidence, notes });
      st.content = working;
      continue;
    }

    if (BASH_TOOLS.has(name)) {
      const command = input ? str(input['command']) : null;
      if (command === null) {
        warnings.push(warn('bad_tool_input', `Bash ${ev.id} sin comando legible.`, 'warn', { adapter: ADAPTER_ID, recordId: ev.id }));
        continue;
      }
      const docs = extractHeredocs(command);
      for (const d of docs) {
        const { st, norm } = stateFor(d.path);
        const notes = resolutionNote(norm);
        const baseEvidence: Evidence[] = [];
        const bashFailed = failed || noResult;
        if (d.body === null) {
          baseEvidence.push(evid(ev, 'unknown', 'heredoc sin terminador', 'El comando termina antes del delimitador.'));
          await addVersion(st, norm, ev, { pathOriginal: d.path, operation: d.append ? 'heredoc_append' : 'heredoc_write', state: 'content_unknown', applied: true, content: null, edits: [], evidence: baseEvidence, notes: [...notes, 'Heredoc no terminado en el comando.'] });
          if (!d.append) st.content = null;
          continue;
        }
        const expansion = !d.quotedDelimiter;
        if (expansion) notes.push('Delimitador sin comillas: el shell puede expandir $VAR y `...` (contenido INFERIDO).');
        if (bashFailed) notes.push(failed ? 'El comando Bash devolvio error: la escritura pudo o no ocurrir.' : 'Sin resultado: la escritura pudo no ocurrir.');
        const certainty: Evidence['certainty'] = !expansion && !bashFailed ? 'confirmed' : 'inferred';
        baseEvidence.push(evid(ev, certainty, 'heredoc en comando Bash', expansion ? 'delimitador sin comillas' : undefined));
        const state: VersionState = bashFailed ? 'unconfirmed' : expansion ? 'unconfirmed' : 'complete';

        if (d.append) {
          if (st.content === null || st.chainBroken) {
            await addVersion(st, norm, ev, { pathOriginal: d.path, operation: 'heredoc_append', state: 'content_unknown', applied: true, content: null, edits: [], evidence: [evid(ev, 'unknown', 'append sobre base desconocida')], notes: [...notes, 'Append sobre contenido desconocido.'] });
            continue;
          }
          const merged = st.content + d.body;
          await addVersion(st, norm, ev, { pathOriginal: d.path, operation: 'heredoc_append', state, applied: true, content: merged, edits: [], evidence: baseEvidence, notes });
          st.content = merged;
        } else {
          await addVersion(st, norm, ev, { pathOriginal: d.path, operation: 'heredoc_write', state, applied: true, content: d.body, edits: [], evidence: baseEvidence, notes });
          st.content = d.body;
          st.chainBroken = false;
        }
      }

      const muts = detectOpaqueMutations(command, ev.id, evid(ev, 'inferred', 'heuristica'));
      for (const m of muts) {
        opaque.push(m);
        if (m.kind === 'delete') {
          for (const p of m.paths) {
            const norm = normalizePath(p, cwd);
            const st = states.get(norm.key);
            if (st) st.possibleDeletions.push({ eventId: ev.id, command, evidence: { ...m.evidence, note: 'Posible borrado detectado por heuristica; no hay confirmacion.' } });
          }
        }
      }
      continue;
    }
  }

  const timelines: FileTimeline[] = order.map((k) => {
    const st = states.get(k) as PathState;
    return { pathKey: k, displayPath: st.displayPath, versions: st.versions, possibleDeletions: st.possibleDeletions };
  });
  return {
    timelines,
    opaqueMutations: opaque,
    offPathEvents: offPath,
    warnings,
    stats: { eventsSeen: events.length, versions: versionCount, byState, opaqueMutations: opaque.length, offPathEvents: offPath.length },
  };
}
