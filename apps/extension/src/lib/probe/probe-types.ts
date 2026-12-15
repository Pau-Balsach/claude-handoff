/**
 * TAREA 0.5 - Tipos y LISTAS CERRADAS de la sonda de claude.ai. Modulo puro (sin DOM, red ni almacenamiento).
 *
 * Regla de privacidad: el informe de la sonda solo contiene NUMEROS y NOMBRES tomados de las listas cerradas de
 * este fichero. Cualquier clave, tipo de bloque, nombre de herramienta o codigo que no este en ellas se cuenta como
 * "other" y NUNCA se publica por su nombre. Nunca hay valores libres (ni texto, ni UUID, ni nombres de archivo).
 * Las listas son nombres de ESQUEMA conocidos; que una clave aparezca en una lista no implica que claude.ai la use.
 */
export const PROBE_SCHEMA = 'claude-handoff-probe/1';
export const PROBE_ORIGIN = 'https://claude.ai';
/** Limite de lectura de la respuesta (D-0.5-5, valor PROVISIONAL sin medir). Superarlo es `too_large`, visible. */
export const MAX_PROBE_BYTES = 32 * 1024 * 1024;
/** Maximo de peticiones por ejecucion (org + detalle). Sin reintentos automaticos. */
export const MAX_PROBE_REQUESTS = 2;
export const PROBE_TIMEOUT_MS = 15_000;
/** ADR-0014: descarga de originales. Maximo por fichero, por exportacion y numero de ficheros. */
export const MAX_FILE_BYTES = 8 * 1024 * 1024;
export const MAX_FILE_TOTAL_BYTES = 24 * 1024 * 1024;
export const MAX_FILE_DOWNLOADS = 32;

/** Categorias de fallo publicas (lista cerrada, D3: nunca mensaje ni pila). */
export const PROBE_CATEGORIES = [
  'no_chat_tab',
  'multiple_chat_tabs',
  'content_unreachable',
  'permission_missing',
  'not_logged_in',
  'not_found',
  'rate_limited',
  'blocked_by_csp',
  'schema_changed',
  'network_error',
  'timeout',
  'too_large',
  'guard_rejected',
] as const;
export type ProbeCategory = (typeof PROBE_CATEGORIES)[number];
export const isProbeCategory = (v: unknown): v is ProbeCategory => (PROBE_CATEGORIES as readonly unknown[]).includes(v);

export const TOP_KEYS = ['uuid', 'name', 'summary', 'model', 'created_at', 'updated_at', 'settings', 'is_starred', 'is_temporary', 'project_uuid', 'current_leaf_message_uuid', 'chat_messages', 'platform', 'effective_thinking_mode', 'is_archived', 'is_multiplayer', 'is_wiggle_enabled', 'misty_jelly', 'offers_allowed', 'unavailable_actions', 'workspace_upgraded'] as const;
export const MESSAGE_KEYS = ['uuid', 'parent_message_uuid', 'sender', 'index', 'text', 'content', 'created_at', 'updated_at', 'truncated', 'stop_reason', 'attachments', 'files', 'files_v2', 'sync_sources', 'input_mode'] as const;
/** Tipos de bloque conocidos o plausibles. El mapeo del adaptador cubre text/thinking/tool_use/tool_result. */
export const BLOCK_TYPES = ['text', 'thinking', 'reasoning', 'redacted_thinking', 'tool_use', 'tool_result', 'server_tool_use', 'web_search_tool_result', 'image', 'document', 'token_budget', 'flag', 'knowledge', 'other'] as const;
/** Claves plausibles de una referencia de archivo/adjunto (solo se informa su PRESENCIA, nunca su valor). */
export const FILE_REF_KEYS = ['file_uuid', 'file_name', 'file_kind', 'file_size', 'created_at', 'thumbnail_url', 'preview_url', 'thumbnail_asset', 'preview_asset', 'document_asset', 'extracted_content', 'mime_type', 'path', 'id', 'uuid', 'name', 'title', 'file_type', 'media_type', 'original_asset', 'size_bytes', 'success'] as const;
export const ARTIFACT_COMMANDS = ['create', 'update', 'rewrite', 'view', 'publish', 'edit', 'list', 'read', 'capabilities', 'open', 'comments', 'reply', 'resolve', 'read_db', 'write_db', 'other'] as const;
/** Nombres de herramienta (se comparan en minusculas). `mcp_tool` agrupa cualquier herramienta `mcp__*` o `servidor:herramienta` sin nombrarla. */
export const TOOL_NAMES = ['artifacts', 'artifact', 'create_file', 'present_files', 'str_replace', 'view', 'bash_tool', 'bash', 'web_search', 'web_fetch', 'repl', 'tool_search', 'show_widget', 'read_me', 'ask_user_input_v0', 'image_search', 'places_search', 'places_map_display_v0', 'weather_fetch', 'fetch_sports_data', 'message_compose_v1', 'recipe_display_v0', 'end_conversation', 'search_mcp_registry', 'suggest_connectors', 'search_plugins', 'search_skills', 'suggest_plugin_install', 'suggest_skills', 'show_recommendation_cards', 'quiz_display_v0', 'chart_display_v0', 'memory_read', 'memory_str_replace', 'memory_create', 'memory_view', 'memory_insert', 'memory_delete', 'memory_rename', 'mcp_tool', 'other'] as const;
/** Normaliza el nombre de una herramienta a la lista cerrada (minusculas; `mcp__x__y` y `x:y` -> `mcp_tool`; el resto -> `other`). */
export function toolBucket(name: unknown): Closed<typeof TOOL_NAMES> {
  if (typeof name !== 'string') return 'other';
  const n = name.trim().toLowerCase();
  if (n.startsWith('mcp__')) return 'mcp_tool';
  const direct = bucket(n, TOOL_NAMES);
  if (direct && direct !== 'other') return direct;
  const tail = n.includes(':') ? n.slice(n.lastIndexOf(':') + 1) : null; // p. ej. `visualize:show_widget`
  if (tail !== null) {
    const t = bucket(tail, TOOL_NAMES);
    return t && t !== 'other' && t !== 'mcp_tool' ? t : 'mcp_tool';
  }
  return 'other';
}
export const WARNING_CODES = ['invalid_json', 'schema_unexpected', 'message_without_uuid', 'duplicate_message_id', 'orphan_parent', 'active_path_fallback', 'duplicate_tool_use', 'duplicate_tool_result', 'tool_use_without_result', 'orphan_tool_result', 'other'] as const;
export const ACTIVE_PATH_STATUSES = ['resolved', 'fallback_source_order', 'not_applicable'] as const;
export const SCHEMA_VERDICTS = ['ok', 'partial', 'schema_changed'] as const;
/** Tipos de bloque que el adaptador MAPEA. Un bloque de estos tipos que cae en `unknown` esta mal formado (no es solo "sin modelar"). */
export const MODELED_BLOCK_TYPES = ['text', 'thinking', 'reasoning', 'tool_use', 'tool_result'] as const;
/** Motivos (lista cerrada) por los que el veredicto es `partial`. Sin esto, `partial` es opaco. */
export const PARTIAL_REASONS = ['invariant_broken', 'path_unresolved', 'malformed_records', 'unknown_blocks', 'unknown_message_keys', 'error_warnings', 'detached_messages'] as const;
/** Tipos de valor JSON (lista cerrada) con los que se describen las claves fuera de lista SIN nombrarlas. */
export const VALUE_TYPES = ['string', 'number', 'boolean', 'null', 'array', 'object'] as const;

export type Closed<T extends readonly string[]> = T[number];

/** Devuelve `name` si esta en la lista cerrada; si no, 'other' (o null si la lista no tiene 'other'). */
export function bucket<T extends readonly string[]>(name: unknown, list: T): Closed<T> | null {
  if (typeof name === 'string' && (list as readonly string[]).includes(name)) return name as Closed<T>;
  return (list as readonly string[]).includes('other') ? ('other' as Closed<T>) : null;
}

export interface ProbeShape {
  schemaVerdict: Closed<typeof SCHEMA_VERDICTS>;
  /** Por que es `partial` (vacio si `ok` o `schema_changed`). */
  partialReasons: Closed<typeof PARTIAL_REASONS>[];
  orgCount: number;
  requests: number;
  responseBytes: number;
  topLevelKeys: string[];
  /** Claves DISTINTAS de nivel superior fuera de la lista cerrada (se conservan en `rawEnvelope`; solo se cuentan). */
  otherTopLevelKeys: number;
  /** Tipos de valor de esas claves (nunca sus nombres ni valores). */
  otherTopLevelKeyTypes: Record<string, number>;
  /** Nombres (filtro ADR-0013, max 12) de esas claves de nivel superior con su tipo de valor (`nombre` -> tipo). Nunca valores. */
  otherTopLevelKeyNames: Record<string, string>;
  messageKeys: string[];
  /** Claves DISTINTAS de mensaje fuera de la lista cerrada: la senal real de deriva de esquema. */
  otherMessageKeys: number;
  otherMessageKeyTypes: Record<string, number>;
  /** Claves DISTINTAS de mensaje presentes en la lista cerrada pero que el adaptador no modela (se conservan en `raw`; esperado, no es deriva). */
  unmodeledKnownMessageKeys: number;
  messages: { total: number; human: number; assistant: number; other: number };
  blockTypes: Record<string, number>;
  toolUse: { total: number; paired: number; errors: number; byName: Record<string, number>; /** Nombres (filtro ADR-0013, minusculas, max 12) de herramientas NO reconocidas. Nunca valores. */ otherNames: string[] };
  fileRefs: { files: number; files_v2: number; attachments: number; total: number };
  /** INFERIDO (no confirmado): indicios de artefactos a partir del nombre de las herramientas. */
  artifactIndicators: { artifactsTool: number; fileCreationTools: number };
  /** Solo recuentos: presencia de claves de referencias de archivo y comandos de la herramienta `artifacts` (INFERIDO). */
  artifactDetail: {
    commands: Record<string, number>;
    distinctIds: number;
    idsWithSeveralOps: number;
    fileRefKeys: Record<string, number>;
    otherFileRefKeys: number;
    /** Nombres de claves de referencia fuera de lista que pasan el filtro de ADR-0013 (solo nombres, nunca valores). */
    otherFileRefKeyNames: string[];
    /** Claves fuera de lista que NO se publican (no pasan el filtro, o exceden el maximo). Solo numero. */
    otherFileRefKeyNamesDropped: number;
    /** Tipo(s) de valor (lista cerrada VALUE_TYPES, unidos con '|') de cada nombre publicado. Nunca el valor. */
    otherFileRefKeyTypes: Record<string, string>;
    /** ADR-0013 (v0.3.10): claves de primer nivel de los objetos fuera de lista, como `padre.hijo` -> tipos. Nunca valores. */
    otherFileRefNestedKeyTypes: Record<string, string>;
    otherFileRefNestedDropped: number;
    refsWithExtractedContent: number;
    refsWithUrlOrAssetHint: number;
  };
  branching: {
    /** Bifurcaciones (incluida la de la raiz, p. ej. primer prompt editado). */
    forkPoints: number;
    /** Mensajes sin padre real (raices del grafo). */
    roots: number;
    activePathStatus: Closed<typeof ACTIVE_PATH_STATUSES>;
    activePathLength: number;
    messagesOffActivePath: number;
    /** Desglose de `messagesOffActivePath`: rama alternativa, posterior a la hoja o desconectado. */
    offPath: { alternativeBranch: number; afterLeaf: number; detached: number };
  };
  parser: {
    inputRecords: number;
    mappedRecords: number;
    preservedRecords: number;
    malformedRecords: number;
    invariantHolds: boolean;
    /** Bloques que el adaptador no mapea (total = sin modelar conocidos + fuera de lista/mal formados). */
    unknownBlocks: number;
    /** De ellos, tipos de la lista cerrada sin mapeo (p. ej. image): conservados, esperado. */
    unmodeledKnownBlocks: number;
    /** OCURRENCIAS (mensaje x clave) de claves de mensaje FUERA de la lista cerrada. */
    unknownMessageKeys: number;
    warningCodes: Record<string, number>;
  };
}

export type ProbeOutcome =
  | { schema: typeof PROBE_SCHEMA; ok: true; shape: ProbeShape }
  | { schema: typeof PROBE_SCHEMA; ok: false; category: ProbeCategory; httpStatus: number | null; requests: number };

export function failure(category: ProbeCategory, httpStatus: number | null = null, requests = 0): ProbeOutcome {
  return { schema: PROBE_SCHEMA, ok: false, category, httpStatus, requests };
}

/** ADR-0013: nombre publicable de una clave fuera de lista: minusculas, digitos y guion bajo, 1-40 caracteres. */
export const SAFE_KEY_NAME = /^[a-z][a-z0-9_]{0,39}$/;
export const MAX_PUBLIC_KEY_NAMES = 12;

/** Separa nombres de claves en publicables (filtro estricto, orden alfabetico, maximo 12) y descartados (solo numero). */
export function splitKeyNames(keys: Iterable<string>): { names: string[]; dropped: number } {
  const safe = new Set<string>();
  let dropped = 0;
  for (const k of keys) {
    if (SAFE_KEY_NAME.test(k)) safe.add(k);
    else dropped += 1;
  }
  const sorted = [...safe].sort();
  return { names: sorted.slice(0, MAX_PUBLIC_KEY_NAMES), dropped: dropped + Math.max(0, sorted.length - MAX_PUBLIC_KEY_NAMES) };
}

/** Sanea el mapa nombre -> tipos: solo nombres que cumplen ADR-0013 y tipos de la lista cerrada. */
export function sanitizeKeyTypes(raw: unknown, allowedTypes: readonly string[]): Record<string, string> {
  const out: Record<string, string> = {};
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return out;
  let n = 0;
  for (const [k, v] of Object.entries(raw)) {
    if (n >= MAX_PUBLIC_KEY_NAMES) break;
    if (!SAFE_KEY_NAME.test(k) || typeof v !== 'string') continue;
    const types = v.split('|');
    if (types.length === 0 || !types.every((t) => allowedTypes.includes(t))) continue;
    out[k] = [...new Set(types)].sort().join('|');
    n += 1;
  }
  return out;
}

/** Nombre anidado publicable `padre.hijo`: cada segmento cumple ADR-0013. */
export function isSafeNestedName(k: string): boolean {
  const parts = k.split('.');
  return parts.length === 2 && parts.every((p) => SAFE_KEY_NAME.test(p));
}

/** Sanea el mapa anidado: solo `padre.hijo` validos con tipos de la lista cerrada. Maximo 12. */
export function sanitizeNestedKeyTypes(raw: unknown, allowedTypes: readonly string[]): Record<string, string> {
  const out: Record<string, string> = {};
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return out;
  let n = 0;
  for (const [k, v] of Object.entries(raw)) {
    if (n >= MAX_PUBLIC_KEY_NAMES) break;
    if (!isSafeNestedName(k) || typeof v !== 'string') continue;
    const types = v.split('|');
    if (!types.every((t) => allowedTypes.includes(t))) continue;
    out[k] = [...new Set(types)].sort().join('|');
    n += 1;
  }
  return out;
}
