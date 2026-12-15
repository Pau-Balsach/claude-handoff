import { bump, emptyReport, evidence, isRecord, normalizePath, sha256Hex, str, warn } from '@claude-handoff/core';
import type { ExtractionReport, ParseResult, PreservedRecord, SourceAdapter, Warning } from '@claude-handoff/core';
import { parseClaudeCodeJsonl } from '@claude-handoff/adapter-claude-code';

export const ADAPTER_ID = 'claude-cowork';

/** Archivo aportado por el usuario en una importacion manual (carpeta o seleccion). */
export interface ImportedFile {
  /** Ruta relativa tal como la da el navegador (webkitRelativePath) o el sistema; admite '\\' y '/'. */
  path: string;
  text?: string;
  bytes?: Uint8Array;
}

/** Ficheros que nunca se leen ni se exportan: se listan solo por nombre. */
const SENSITIVE = [/(^|\/)\.audit-key$/i, /(^|\/)\.claude\.json$/i, /(^|\/)\.credentials[^/]*$/i, /(^|\/)\.env(\..*)?$/i];

/** True si la ruta apunta a un fichero que NUNCA se debe leer ni exportar (se lista solo por nombre). */
export function isSensitivePath(path: string): boolean {
  const p = normalizePath(path).path;
  return SENSITIVE.some((re) => re.test(p));
}

export interface SkippedSensitive {
  path: string;
  reason: 'sensitive_filename';
}

export interface InventoriedFile {
  path: string;
  area: 'outputs' | 'uploads';
  bytes: number | null;
  sha256: string | null;
  certainty: 'confirmed';
}

export interface AuditSummary {
  path: string;
  records: number;
  malformed: number;
  typeCounts: Record<string, number>;
  /** La cadena HMAC NO se verifica (la clave esta cifrada con el sistema). */
  integrity: 'not_verified';
  userTexts: string[];
}

export interface TranscriptOverlap {
  auditUserTexts: number;
  transcriptUserTexts: number;
  matched: number;
  onlyInAudit: number;
  onlyInTranscript: number;
}

export interface CoworkSession {
  sessionId: string;
  recordPath: string;
  record: unknown;
  title: string | null;
  model: string | null;
  cwd: string | null;
  createdAt: string | null;
  cliSessionId: string | null;
  transcriptPaths: string[];
  /** Resultado del parser de Claude Code sobre el transcript anidado (si existe). */
  parsed: ParseResult | null;
  audit: AuditSummary | null;
  overlap: TranscriptOverlap | null;
  files: InventoriedFile[];
  skippedSensitive: SkippedSensitive[];
  /** Sub-agentes y resultados de herramientas detectados (no leidos en 0-A). */
  unreadSideFiles: string[];
  warnings: Warning[];
}

export interface CoworkParseResult {
  sessions: CoworkSession[];
  /** Ficheros del import que no pertenecen a ninguna sesion reconocida. */
  unassigned: string[];
  report: ExtractionReport;
}

function text(f: ImportedFile): string | null {
  if (typeof f.text === 'string') return f.text;
  if (f.bytes) return new TextDecoder('utf-8').decode(f.bytes);
  return null;
}

function userTextOfAuditLine(obj: Record<string, unknown>): string | null {
  if (obj['type'] !== 'user') return null;
  const msg = obj['message'];
  if (!isRecord(msg)) return null;
  const c = msg['content'];
  if (typeof c === 'string') return c;
  if (Array.isArray(c)) {
    const parts = c.filter((b) => isRecord(b) && b['type'] === 'text').map((b) => String((b as Record<string, unknown>)['text']));
    return parts.length ? parts.join('\n') : null;
  }
  return null;
}

function transcriptUserTexts(parsed: ParseResult): string[] {
  const out: string[] = [];
  for (const conv of parsed.conversations) {
    for (const m of conv.messages) {
      if (m.role !== 'user' || m.toolResultOnly) continue;
      const t = m.blocks.filter((b) => b.type === 'text').map((b) => (b.type === 'text' ? b.text : '')).join('\n');
      if (t) out.push(t);
    }
  }
  return out;
}

export async function parseClaudeCoworkImport(files: ImportedFile[]): Promise<CoworkParseResult> {
  const report = emptyReport(ADAPTER_ID);
  const normalized = files.map((f) => ({ file: f, path: normalizePath(f.path).path }));
  report.inputRecords = files.length;

  // 1) Localizar registros de sesion: local_<id>.json en cualquier profundidad.
  const recordRe = /(^|\/)(local_[^/]+)\.json$/;
  const sessionRecords = normalized.filter((n) => recordRe.test(n.path));
  const sessions: CoworkSession[] = [];
  const assigned = new Set<string>();

  for (const rec of sessionRecords) {
    const m = recordRe.exec(rec.path);
    if (!m) continue;
    const dirName = m[2] as string; // local_<id>
    const baseDir = rec.path.slice(0, rec.path.length - `${dirName}.json`.length); // termina en '/' o ''
    const sessionDir = `${baseDir}${dirName}/`;
    const swarnings: Warning[] = [];
    assigned.add(rec.path);

    let record: unknown = null;
    const recText = text(rec.file);
    if (recText === null) {
      swarnings.push(warn('record_unreadable', `No se pudo leer ${rec.path}.`, 'error', { adapter: ADAPTER_ID, path: rec.path }));
    } else {
      try {
        record = JSON.parse(recText);
      } catch {
        swarnings.push(warn('record_invalid_json', `${rec.path} no es JSON valido.`, 'error', { adapter: ADAPTER_ID, path: rec.path }));
      }
    }
    const r = isRecord(record) ? record : {};

    const inside = normalized.filter((n) => n.path.startsWith(sessionDir));
    for (const n of inside) assigned.add(n.path);

    const skipped: SkippedSensitive[] = [];
    const readable = inside.filter((n) => {
      if (isSensitivePath(n.path)) {
        skipped.push({ path: n.path, reason: 'sensitive_filename' });
        return false;
      }
      return true;
    });

    // 2) Transcript anidado en formato Claude Code: .claude/projects/<slug>/<cliSessionId>.jsonl
    const transcriptRe = new RegExp(`^${sessionDir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\.claude/projects/[^/]+/[^/]+\\.jsonl$`);
    const transcripts = readable.filter((n) => transcriptRe.test(n.path));
    const unread = readable
      .filter((n) => /\/(subagents|tool-results|workflows)\//.test(n.path))
      .map((n) => n.path);

    let parsed: ParseResult | null = null;
    if (transcripts.length > 0) {
      // Puede haber varios; se usa el que coincide con cliSessionId si existe, si no el primero (aviso).
      const cli = str(r['cliSessionId']);
      const chosen = (cli && transcripts.find((t) => t.path.endsWith(`/${cli}.jsonl`))) || transcripts[0];
      if (!chosen) throw new Error('unreachable');
      if (transcripts.length > 1) {
        swarnings.push(warn('multiple_transcripts', `Hay ${transcripts.length} transcripts anidados; se analiza ${chosen.path}.`, 'warn', { adapter: ADAPTER_ID, path: chosen.path }));
      }
      const t = text(chosen.file);
      if (t !== null) {
        parsed = parseClaudeCodeJsonl({ text: t, sourcePath: chosen.path, surface: 'claude-cowork', sessionIdHint: str(r['sessionId']) ?? dirName });
      }
    } else {
      swarnings.push(warn('no_nested_transcript', 'No hay transcript .claude/projects/... en la sesion importada.', 'warn', { adapter: ADAPTER_ID, path: sessionDir }));
    }

    // 3) audit.jsonl: solo lectura, sin verificar la cadena HMAC.
    let audit: AuditSummary | null = null;
    const auditFile = readable.find((n) => n.path === `${sessionDir}audit.jsonl`);
    if (auditFile) {
      const t = text(auditFile.file);
      if (t !== null) {
        const counts: Record<string, number> = {};
        const userTexts: string[] = [];
        let records = 0;
        let malformed = 0;
        for (const line of t.split(/\r?\n/)) {
          if (line.trim() === '') continue;
          records++;
          try {
            const o: unknown = JSON.parse(line);
            if (!isRecord(o)) {
              malformed++;
              continue;
            }
            bump(counts, str(o['type']) ?? '(no type)');
            const ut = userTextOfAuditLine(o);
            if (ut) userTexts.push(ut);
          } catch {
            malformed++;
          }
        }
        audit = { path: auditFile.path, records, malformed, typeCounts: counts, integrity: 'not_verified', userTexts };
        if (malformed > 0) swarnings.push(warn('audit_malformed_lines', `${malformed} lineas de audit.jsonl no son JSON valido.`, 'warn', { adapter: ADAPTER_ID, path: auditFile.path }));
      }
    } else {
      swarnings.push(warn('no_audit', 'No se encontro audit.jsonl.', 'info', { adapter: ADAPTER_ID, path: sessionDir }));
    }

    // 4) Solapamiento audit.jsonl vs transcript anidado (decision de canonicidad pendiente).
    let overlap: TranscriptOverlap | null = null;
    if (audit && parsed) {
      const a = [...audit.userTexts];
      const tx = transcriptUserTexts(parsed);
      let matched = 0;
      const pool = [...tx];
      for (const x of a) {
        const idx = pool.indexOf(x);
        if (idx >= 0) {
          matched++;
          pool.splice(idx, 1);
        }
      }
      overlap = {
        auditUserTexts: a.length,
        transcriptUserTexts: tx.length,
        matched,
        onlyInAudit: a.length - matched,
        onlyInTranscript: tx.length - matched,
      };
    }

    // 5) Inventario de outputs/ y uploads/ (confirmado: existen en el import).
    const inv: InventoriedFile[] = [];
    for (const n of readable) {
      const rel = n.path.slice(sessionDir.length);
      const area = rel.startsWith('outputs/') ? 'outputs' : rel.startsWith('uploads/') ? 'uploads' : null;
      if (!area) continue;
      const bytes = n.file.bytes ?? (typeof n.file.text === 'string' ? new TextEncoder().encode(n.file.text) : null);
      inv.push({ path: n.path, area, bytes: bytes ? bytes.length : null, sha256: bytes ? await sha256Hex(bytes) : null, certainty: 'confirmed' });
    }

    sessions.push({
      sessionId: str(r['sessionId']) ?? dirName,
      recordPath: rec.path,
      record,
      title: str(r['title']),
      model: str(r['model']),
      cwd: str(r['cwd']),
      createdAt: str(r['createdAt']),
      cliSessionId: str(r['cliSessionId']),
      transcriptPaths: transcripts.map((t) => t.path),
      parsed,
      audit,
      overlap,
      files: inv,
      skippedSensitive: skipped,
      unreadSideFiles: unread,
      warnings: swarnings,
    });
    report.mappedRecords++;
    bump(report.typeCounts, 'session');
  }

  const unassigned = normalized.filter((n) => !assigned.has(n.path)).map((n) => n.path);
  // Todo fichero de entrada se contabiliza: o pertenece a una sesion (mapeado) o queda sin asignar (conservado).
  const inSessions = assigned.size;
  report.mappedRecords = inSessions;
  report.preservedRecords = unassigned.length;
  if (sessionRecords.length === 0) {
    report.warnings.push(warn('no_sessions_found', 'No se encontro ningun local_<id>.json en la importacion.', 'error', { adapter: ADAPTER_ID }));
  }
  if (unassigned.length > 0) {
    report.warnings.push(warn('unassigned_files', `${unassigned.length} ficheros no pertenecen a ninguna sesion reconocida.`, 'info', { adapter: ADAPTER_ID }));
  }
  void evidence; // reservado para la fase 3 (evidencia por fichero)
  return { sessions, unassigned, report };
}

export const claudeCoworkAdapter: SourceAdapter<ImportedFile[]> = {
  id: ADAPTER_ID,
  surface: 'claude-cowork',
  // El contrato comun devuelve ParseResult; Cowork tiene estructura de sesiones, por eso expone
  // parseClaudeCoworkImport directamente y aqui devuelve las conversaciones agregadas.
  async parse(input: ImportedFile[]): Promise<ParseResult> {
    const r = await parseClaudeCoworkImport(input);
    const preserved: PreservedRecord[] = r.unassigned.map((p) => ({ line: null, kind: 'unknown_type', type: 'unassigned_file', raw: { path: p } }));
    return {
      conversations: r.sessions.flatMap((s) => s.parsed?.conversations ?? []),
      toolEvents: r.sessions.flatMap((s) => s.parsed?.toolEvents ?? []),
      preserved,
      report: r.report,
    };
  }
};
