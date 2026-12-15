import {
  SCHEMA_VERSION,
  bump,
  emptyReport,
  evidence,
  isRecord,
  pairToolEvents,
  str,
  warn,
} from '@claude-handoff/core';
import type {
  BranchPoint,
  ContentBlock,
  Conversation,
  Evidence,
  Message,
  ParseResult,
  PreservedRecord,
  Role,
  SourceAdapter,
  Surface,
  Warning,
} from '@claude-handoff/core';

export const ADAPTER_ID = 'claude-code';

/**
 * El formato JSONL de Claude Code es INTERNO y no esta documentado oficialmente (Anthropic lo declara
 * inestable). Esta lista procede de documentacion de terceros (txcript) y puede quedarse corta:
 * cualquier otro tipo se conserva igualmente como 'unknown_type'.
 */
const BOOKKEEPING_TYPES = new Set([
  'file-history-snapshot',
  'file-history-delta',
  'attachment',
  'queue-operation',
  'mode',
  'last-prompt',
  'ai-title',
  'custom-title',
  'agent-name',
  'system',
  'pr-link',
]);

export interface ClaudeCodeInput {
  /** Contenido completo del .jsonl. */
  text: string;
  sourcePath?: string;
  /** Superficie que se declara en la conversacion (Cowork reutiliza este parser). */
  surface?: Surface;
  /** Se usa solo si ninguna linea trae sessionId. */
  sessionIdHint?: string;
}

function mapBlock(raw: unknown): ContentBlock {
  if (!isRecord(raw)) return { type: 'unknown', originalType: null, raw };
  const t = raw['type'];
  if (t === 'text' && typeof raw['text'] === 'string') return { type: 'text', text: raw['text'] };
  if (t === 'thinking') {
    const text = str(raw['thinking']) ?? str(raw['text']) ?? '';
    return { type: 'thinking', text };
  }
  if (t === 'tool_use' && typeof raw['id'] === 'string' && typeof raw['name'] === 'string') {
    return { type: 'tool_use', toolUseId: raw['id'], name: raw['name'], input: raw['input'] ?? null };
  }
  if (t === 'tool_result' && typeof raw['tool_use_id'] === 'string') {
    const err = raw['is_error'];
    return {
      type: 'tool_result',
      toolUseId: raw['tool_use_id'],
      content: raw['content'] ?? null,
      isError: typeof err === 'boolean' ? err : null,
    };
  }
  return { type: 'unknown', originalType: typeof t === 'string' ? t : null, raw };
}

function mapRole(type: string, message: Record<string, unknown> | null): Role {
  const r = message ? message['role'] : undefined;
  if (r === 'user' || r === 'assistant' || r === 'system') return r;
  return type === 'user' ? 'user' : type === 'assistant' ? 'assistant' : 'unknown';
}

export function parseClaudeCodeJsonl(input: ClaudeCodeInput): ParseResult {
  const surface: Surface = input.surface ?? 'claude-code';
  const report = emptyReport(ADAPTER_ID);
  const warnings: Warning[] = report.warnings;
  const preserved: PreservedRecord[] = [];
  const messages: Message[] = [];
  const src = (line?: number, recordId?: string) => ({
    adapter: ADAPTER_ID,
    ...(input.sourcePath ? { path: input.sourcePath } : {}),
    ...(line !== undefined ? { line } : {}),
    ...(recordId ? { recordId } : {}),
  });

  let sessionId: string | null = null;
  let cwd: string | null = null;
  let gitBranch: string | null = null;
  let clientVersion: string | null = null;
  let model: string | null = null;
  let firstTs: string | null = null;
  let lastTs: string | null = null;
  let title: string | null = null;
  const seenIds = new Set<string>();

  const lines = input.text.split(/\r?\n/);
  lines.forEach((lineText, i) => {
    const lineNo = i + 1;
    if (lineText.trim() === '') {
      // La ultima linea vacia tras el \n final no es un registro.
      report.blankLines++;
      return;
    }
    report.inputRecords++;

    let obj: unknown;
    try {
      obj = JSON.parse(lineText);
    } catch {
      report.malformedRecords++;
      preserved.push({ line: lineNo, kind: 'malformed', type: null, raw: null, rawText: lineText });
      warnings.push(warn('malformed_line', `Linea ${lineNo} no es JSON valido (conservada tal cual).`, 'warn', src(lineNo)));
      return;
    }
    if (!isRecord(obj)) {
      report.malformedRecords++;
      preserved.push({ line: lineNo, kind: 'malformed', type: null, raw: obj, rawText: lineText });
      warnings.push(warn('non_object_line', `Linea ${lineNo} no es un objeto JSON.`, 'warn', src(lineNo)));
      return;
    }

    const type = str(obj['type']);
    bump(report.typeCounts, type ?? '(no type)');

    // Metadatos de sesion: primera aparicion de cada campo.
    sessionId ??= str(obj['sessionId']);
    cwd ??= str(obj['cwd']);
    gitBranch ??= str(obj['gitBranch']);
    clientVersion ??= str(obj['version']);
    const ts = str(obj['timestamp']);
    if (ts) {
      firstTs ??= ts;
      lastTs = ts;
    }

    if (type === 'summary') {
      report.mappedRecords++;
      title ??= str(obj['summary']);
      return;
    }

    if (type === 'user' || type === 'assistant') {
      const message = isRecord(obj['message']) ? (obj['message'] as Record<string, unknown>) : null;
      let id = str(obj['uuid']);
      let idEvidence: Evidence | null = null;
      if (!id) {
        id = `line-${lineNo}`;
        idEvidence = evidence('inferred', 'id sintetico por numero de linea', src(lineNo), 'La linea no trae uuid.');
        warnings.push(warn('missing_uuid', `Linea ${lineNo} sin uuid: id sintetico ${id}.`, 'warn', src(lineNo)));
      }
      if (seenIds.has(id)) {
        warnings.push(warn('duplicate_message_id', `uuid duplicado: ${id}`, 'warn', src(lineNo, id)));
      }
      seenIds.add(id);

      const content = message ? message['content'] : undefined;
      const blocks: ContentBlock[] = [];
      if (typeof content === 'string') blocks.push({ type: 'text', text: content });
      else if (Array.isArray(content)) for (const b of content) blocks.push(mapBlock(b));
      else if (message === null) {
        warnings.push(warn('message_without_payload', `Linea ${lineNo} (${type}) sin objeto message.`, 'warn', src(lineNo, id)));
      }
      for (const b of blocks) if (b.type === 'unknown') bump(report.typeCounts, `unknown_block:${b.originalType ?? 'null'}`);

      if (type === 'assistant' && message) model ??= str(message['model']);

      const role = mapRole(type, message);
      messages.push({
        id,
        parentId: str(obj['parentUuid']),
        role,
        timestamp: ts,
        blocks,
        sourceIndex: lineNo,
        onActivePath: null,
        toolResultOnly: role === 'user' && blocks.length > 0 && blocks.every((b) => b.type === 'tool_result'),
        sidechain: obj['isSidechain'] === true,
        evidence: idEvidence ?? evidence('confirmed', `linea type=${type}`, src(lineNo, id)),
        raw: obj,
      });
      report.mappedRecords++;
      return;
    }

    // Todo lo demas se conserva integro.
    const known = type !== null && BOOKKEEPING_TYPES.has(type);
    report.preservedRecords++;
    preserved.push({ line: lineNo, kind: known ? 'bookkeeping' : 'unknown_type', type, raw: obj });
    if (!known) {
      warnings.push(
        warn('unknown_record_type', `Tipo de registro no reconocido: ${type ?? '(sin type)'} (linea ${lineNo}); conservado.`, 'info', src(lineNo)),
      );
    }
  });

  // ---- Rama activa (INFERIDA: Claude Code no documenta un marcador de hoja) ----
  const byId = new Map<string, Message>();
  for (const m of messages) if (!byId.has(m.id)) byId.set(m.id, m);

  const children = new Map<string, string[]>();
  for (const m of messages) {
    if (m.parentId) {
      const arr = children.get(m.parentId) ?? [];
      arr.push(m.id);
      children.set(m.parentId, arr);
    }
  }

  const mainline = messages.filter((m) => !m.sidechain);
  const leaf = mainline.length > 0 ? (mainline[mainline.length - 1] as Message) : null;
  let activePath: string[] = [];
  let status: Conversation['activePathStatus'] = 'resolved';
  let pathEvidence: Evidence;

  if (!leaf) {
    status = 'not_applicable';
    pathEvidence = evidence('unknown', 'sin mensajes', src());
  } else {
    const seen = new Set<string>();
    const path: string[] = [];
    let cur: Message | undefined = leaf;
    let failure: string | null = null;
    while (cur) {
      if (seen.has(cur.id)) {
        failure = `ciclo en ${cur.id}`;
        break;
      }
      seen.add(cur.id);
      path.push(cur.id);
      if (!cur.parentId) break;
      const parent: Message | undefined = byId.get(cur.parentId);
      if (!parent) {
        // Normal en sesiones reanudadas/compactadas: el padre puede estar en otro fichero.
        warnings.push(
          warn('parent_not_in_file', `El padre ${cur.parentId} de ${cur.id} no esta en este fichero (sesion reanudada o parcial).`, 'info', src()),
        );
        break;
      }
      cur = parent;
    }
    if (failure) {
      status = 'fallback_source_order';
      activePath = mainline.map((m) => m.id);
      warnings.push(warn('active_path_fallback', `Rama activa no resuelta (${failure}); se usa el orden del fichero.`, 'error', src()));
      pathEvidence = evidence('unknown', 'orden del fichero', src(), failure);
    } else {
      activePath = path.reverse();
      pathEvidence = evidence('inferred', 'ultima linea no-sidechain -> parentUuid', src(leaf.sourceIndex, leaf.id), 'Heuristica: no hay marcador de hoja documentado.');
      const onPath = new Set(activePath);
      for (const m of messages) m.onActivePath = onPath.has(m.id);
    }
  }

  const branchPoints: BranchPoint[] = [];
  for (const [parentId, childIds] of children) {
    const mainChildren = childIds.filter((c) => !byId.get(c)?.sidechain);
    if (mainChildren.length > 1) {
      branchPoints.push({
        parentId,
        childIds: mainChildren,
        activeChildId: status === 'resolved' ? mainChildren.find((c) => activePath.includes(c)) ?? null : null,
      });
    }
  }

  const conversation: Conversation = {
    schemaVersion: SCHEMA_VERSION,
    provider: 'claude',
    surface,
    id: sessionId ?? input.sessionIdHint ?? 'unknown-session',
    title,
    model,
    createdAt: firstTs,
    updatedAt: lastTs,
    cwd,
    gitBranch,
    clientVersion,
    activeLeafId: status === 'resolved' && leaf ? leaf.id : null,
    activePath,
    activePathStatus: status,
    activePathEvidence: pathEvidence,
    branchPoints,
    messages,
    rawEnvelope: {},
  };

  const toolEvents = pairToolEvents(ADAPTER_ID, messages, warnings);
  return { conversations: [conversation], toolEvents, preserved, report };
}

export const claudeCodeAdapter: SourceAdapter<ClaudeCodeInput> = {
  id: ADAPTER_ID,
  surface: 'claude-code',
  parse: parseClaudeCodeJsonl,
};
