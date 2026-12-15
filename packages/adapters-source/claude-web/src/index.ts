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
  Warning,
} from '@claude-handoff/core';

export const ADAPTER_ID = 'claude-web';

/**
 * Valor centinela que, segun lo observado por la comunidad, usa claude.ai como "padre" de la raiz.
 * NO esta documentado oficialmente: se trata como inferido y no es obligatorio (un padre null tambien vale).
 */
export const NIL_UUID = '00000000-0000-4000-8000-000000000000';

export interface ClaudeWebInput {
  /** Respuesta JSON de detalle de conversacion (objeto, o texto JSON). */
  detail: unknown;
  sourcePath?: string;
}

function mapRole(sender: unknown): Role {
  if (sender === 'human' || sender === 'user') return 'user';
  if (sender === 'assistant') return 'assistant';
  if (sender === 'system') return 'system';
  return 'unknown';
}

function mapBlock(raw: unknown): ContentBlock {
  if (!isRecord(raw)) return { type: 'unknown', originalType: null, raw };
  const t = raw['type'];
  if (t === 'text' && typeof raw['text'] === 'string') return { type: 'text', text: raw['text'] };
  if (t === 'thinking' || t === 'reasoning') {
    const text = str(raw['thinking']) ?? str(raw['text']);
    if (text !== null) return { type: 'thinking', text };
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

function fileRefs(raw: Record<string, unknown>): ContentBlock[] {
  const out: ContentBlock[] = [];
  for (const origin of ['files', 'files_v2', 'attachments'] as const) {
    const arr = raw[origin];
    if (!Array.isArray(arr)) continue;
    for (const item of arr) {
      const r = isRecord(item) ? item : {};
      out.push({
        type: 'file_ref',
        origin,
        fileId: str(r['file_uuid']) ?? str(r['id']) ?? str(r['uuid']),
        name: str(r['file_name']) ?? str(r['name']) ?? str(r['title']),
        mimeType: str(r['mime_type']) ?? str(r['file_kind']),
        content: typeof r['extracted_content'] === 'string' && r['extracted_content'] !== '' ? r['extracted_content'] : null,
        raw: item,
      });
    }
  }
  return out;
}

/** Claves de mensaje que el adaptador MODELA. El resto se conserva integro en `Message.raw` (no se pierde nada). */
export const MODELED_MESSAGE_KEYS: readonly string[] = [
  'uuid',
  'parent_message_uuid',
  'sender',
  'created_at',
  'text',
  'content',
  'files',
  'files_v2',
  'attachments',
];
const KNOWN_MESSAGE_KEYS = new Set<string>(MODELED_MESSAGE_KEYS);

export function parseClaudeWebConversation(input: ClaudeWebInput): ParseResult {
  const report = emptyReport(ADAPTER_ID);
  const warnings: Warning[] = report.warnings;
  const src = (recordId?: string) => ({
    adapter: ADAPTER_ID,
    ...(input.sourcePath ? { path: input.sourcePath } : {}),
    ...(recordId ? { recordId } : {}),
  });

  let detail = input.detail;
  if (typeof detail === 'string') {
    try {
      detail = JSON.parse(detail);
    } catch {
      warnings.push(warn('invalid_json', 'El texto de entrada no es JSON valido.', 'error', src()));
      report.inputRecords = 1;
      report.malformedRecords = 1;
      return {
        conversations: [],
        toolEvents: [],
        preserved: [{ line: null, kind: 'malformed', type: null, raw: null, rawText: String(input.detail) }],
        report,
      };
    }
  }

  if (!isRecord(detail) || !Array.isArray(detail['chat_messages'])) {
    // Esquema inesperado: se conserva TODO y se avisa. No se inventa nada.
    warnings.push(
      warn('schema_unexpected', 'Falta chat_messages[]: el esquema de claude.ai pudo cambiar.', 'error', src()),
    );
    report.inputRecords = 1;
    report.preservedRecords = 1;
    return {
      conversations: [],
      toolEvents: [],
      preserved: [{ line: null, kind: 'unknown_type', type: null, raw: detail }],
      report,
    };
  }

  const rawMessages = detail['chat_messages'] as unknown[];
  report.inputRecords = rawMessages.length;
  const messages: Message[] = [];
  const preserved: PreservedRecord[] = [];

  rawMessages.forEach((raw, index) => {
    if (!isRecord(raw) || typeof raw['uuid'] !== 'string') {
      report.preservedRecords++;
      preserved.push({ line: index, kind: 'unknown_type', type: null, raw });
      warnings.push(warn('message_without_uuid', `Mensaje #${index} sin uuid valido: conservado en preserved.`, 'warn', src()));
      return;
    }
    const id = raw['uuid'];
    const parent = typeof raw['parent_message_uuid'] === 'string' ? raw['parent_message_uuid'] : null;
    const blocks: ContentBlock[] = [];
    let usedTextFallback = false;
    if (Array.isArray(raw['content'])) {
      for (const b of raw['content']) blocks.push(mapBlock(b));
    } else if (typeof raw['text'] === 'string' && raw['text'].length > 0) {
      blocks.push({ type: 'text', text: raw['text'] });
      usedTextFallback = true;
    }
    blocks.push(...fileRefs(raw));

    for (const k of Object.keys(raw)) {
      if (!KNOWN_MESSAGE_KEYS.has(k)) bump(report.typeCounts, `message_key:${k}`);
    }
    for (const b of blocks) if (b.type === 'unknown') bump(report.typeCounts, `unknown_block:${b.originalType ?? 'null'}`);
    bump(report.typeCounts, `sender:${String(raw['sender'])}`);

    const ev: Evidence = evidence(
      'confirmed',
      usedTextFallback ? 'chat_messages[].text (sin content[])' : 'chat_messages[].content[]',
      src(id),
    );
    messages.push({
      id,
      parentId: parent,
      role: mapRole(raw['sender']),
      timestamp: str(raw['created_at']),
      blocks,
      sourceIndex: index,
      onActivePath: null,
      toolResultOnly: false,
      sidechain: false,
      evidence: ev,
      raw,
    });
    report.mappedRecords++;
  });

  // ---- Grafo y rama activa ----
  const byId = new Map<string, Message>();
  for (const m of messages) {
    if (byId.has(m.id)) {
      warnings.push(warn('duplicate_message_id', `uuid de mensaje duplicado: ${m.id}`, 'warn', src(m.id)));
      continue;
    }
    byId.set(m.id, m);
  }

  const isRootParent = (p: string | null): boolean => !p || p === NIL_UUID;
  const children = new Map<string, string[]>();
  /** Mensajes sin padre real (parent null o centinela nil): raices del grafo. Si hay mas de una, hay una bifurcacion en la raiz. */
  const rootIds: string[] = [];
  for (const m of messages) {
    if (byId.get(m.id) !== m) continue; // duplicados ya avisados
    if (isRootParent(m.parentId)) {
      rootIds.push(m.id);
      continue;
    }
    const parentId = m.parentId as string;
    if (!byId.has(parentId)) {
      warnings.push(warn('orphan_parent', `Mensaje ${m.id} apunta a un padre inexistente (${parentId}).`, 'warn', src(m.id)));
    }
    const arr = children.get(parentId) ?? [];
    arr.push(m.id);
    children.set(parentId, arr);
  }

  const leafId = str(detail['current_leaf_message_uuid']);
  let activePath: string[] = [];
  let status: Conversation['activePathStatus'] = 'resolved';
  let pathEvidence: Evidence;

  const resolve = (): string[] | string => {
    if (!leafId) return 'current_leaf_message_uuid ausente';
    if (!byId.has(leafId)) return 'current_leaf_message_uuid no existe en chat_messages';
    const seen = new Set<string>();
    const path: string[] = [];
    let cur: string | null = leafId;
    while (cur) {
      if (seen.has(cur)) return `ciclo detectado en ${cur}`;
      seen.add(cur);
      const m = byId.get(cur);
      if (!m) return `padre inexistente: ${cur}`;
      path.push(cur);
      cur = m.parentId && m.parentId !== NIL_UUID ? m.parentId : null;
    }
    return path.reverse();
  };

  const resolved = resolve();
  if (typeof resolved === 'string') {
    status = 'fallback_source_order';
    activePath = messages.map((m) => m.id);
    warnings.push(
      warn('active_path_fallback', `No se pudo resolver la rama activa (${resolved}); se usa el orden de la fuente.`, 'error', src()),
    );
    pathEvidence = evidence('unknown', 'orden de la fuente', src(), `Rama activa no resuelta: ${resolved}`);
  } else {
    activePath = resolved;
    pathEvidence = evidence('confirmed', 'current_leaf_message_uuid -> padres', src(leafId ?? undefined));
    const onPath = new Set(activePath);
    for (const m of messages) m.onActivePath = onPath.has(m.id);
  }

  const branchPoints: BranchPoint[] = [];
  if (rootIds.length > 1) {
    const active = status === 'resolved' ? rootIds.find((c) => activePath.includes(c)) ?? null : null;
    branchPoints.push({ parentId: null, childIds: rootIds, activeChildId: active });
  }
  for (const [parentId, childIds] of children) {
    if (childIds.length > 1) {
      const active = status === 'resolved' ? childIds.find((c) => activePath.includes(c)) ?? null : null;
      branchPoints.push({ parentId, childIds, activeChildId: active });
    }
  }

  // Campos de nivel superior no modelados: se conservan.
  const rawEnvelope: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(detail)) if (k !== 'chat_messages') rawEnvelope[k] = v;

  const conversation: Conversation = {
    schemaVersion: SCHEMA_VERSION,
    provider: 'claude',
    surface: 'claude-web',
    id: str(detail['uuid']) ?? 'unknown-conversation',
    title: str(detail['name']),
    model: str(detail['model']),
    createdAt: str(detail['created_at']),
    updatedAt: str(detail['updated_at']),
    cwd: null,
    gitBranch: null,
    clientVersion: null,
    activeLeafId: status === 'resolved' ? leafId : null,
    activePath,
    activePathStatus: status,
    activePathEvidence: pathEvidence,
    branchPoints,
    messages,
    rawEnvelope,
  };

  const toolEvents = pairToolEvents(ADAPTER_ID, messages, warnings);
  return { conversations: [conversation], toolEvents, preserved, report };
}

export const claudeWebAdapter: SourceAdapter<ClaudeWebInput> = {
  id: ADAPTER_ID,
  surface: 'claude-web',
  parse: parseClaudeWebConversation,
};

/** Por que un mensaje NO esta en la ruta activa (lista cerrada; solo tiene sentido si la ruta se resolvio). */
export type OffPathKind = 'alternative_branch' | 'after_leaf' | 'detached';
export interface OffPathSummary {
  alternativeBranch: number;
  afterLeaf: number;
  detached: number;
  /** Mensajes sin padre real (raices). Mas de uno = bifurcacion en la raiz (p. ej. primer prompt editado). */
  roots: number;
}

/**
 * Clasifica los mensajes fuera de la ruta activa, solo con la estructura del grafo (nunca contenido):
 *  - `alternative_branch`: cuelga de un nodo que SI esta en la ruta (rama regenerada/editada) o es otra raiz hermana;
 *  - `after_leaf`: descendiente de la hoja actual (existe en la fuente pero es posterior a `current_leaf_message_uuid`);
 *  - `detached`: no conecta con la ruta activa por ningun camino de padres (grafo incompleto: requiere revision).
 * Funcion pura y total: ciclos y padres inexistentes no la hacen fallar.
 */
export function classifyOffPath(conversation: Pick<Conversation, 'messages' | 'activePath' | 'activePathStatus' | 'activeLeafId'>): OffPathSummary {
  const out: OffPathSummary = { alternativeBranch: 0, afterLeaf: 0, detached: 0, roots: 0 };
  const byId = new Map<string, Message>();
  for (const m of conversation.messages) if (!byId.has(m.id)) byId.set(m.id, m);
  const isRoot = (m: Message): boolean => !m.parentId || m.parentId === NIL_UUID;
  for (const m of byId.values()) if (isRoot(m)) out.roots += 1;
  if (conversation.activePathStatus !== 'resolved') return out;
  const onPath = new Set(conversation.activePath);
  const rootsOnPath = [...byId.values()].some((m) => isRoot(m) && onPath.has(m.id));
  for (const m of byId.values()) {
    if (onPath.has(m.id)) continue;
    const seen = new Set<string>();
    let cur: Message | undefined = m;
    let hit: string | null = null;
    let reachedRoot = false;
    while (cur && !seen.has(cur.id)) {
      seen.add(cur.id);
      if (cur !== m && onPath.has(cur.id)) {
        hit = cur.id;
        break;
      }
      if (isRoot(cur)) {
        reachedRoot = true;
        break;
      }
      cur = cur.parentId ? byId.get(cur.parentId) : undefined;
    }
    if (hit !== null) {
      if (hit === conversation.activeLeafId) out.afterLeaf += 1;
      else out.alternativeBranch += 1;
    } else if (reachedRoot && rootsOnPath) {
      out.alternativeBranch += 1; // subarbol de otra raiz hermana (bifurcacion en la raiz)
    } else {
      out.detached += 1;
    }
  }
  return out;
}
