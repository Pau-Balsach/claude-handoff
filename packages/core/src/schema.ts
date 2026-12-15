/**
 * Esquema neutral (borrador 0.1). No depende de ningun proveedor.
 * Principio: nada se descarta. Lo que no se sabe modelar se conserva en `raw`
 * o en PreservedRecord, y cada dato lleva su grado de certeza.
 */
export const SCHEMA_VERSION = '0.1.0-draft';

/** confirmed: lo dice la fuente de forma directa. inferred: deduccion nuestra.
 *  unknown: la fuente no lo dice. unrecoverable: sabemos que existio y no se puede recuperar. */
export type Certainty = 'confirmed' | 'inferred' | 'unknown' | 'unrecoverable';

export interface SourceRef {
  adapter: string;
  path?: string;
  line?: number;
  recordId?: string;
}

export interface Evidence {
  certainty: Certainty;
  method: string;
  source: SourceRef;
  note?: string;
}

export type Surface = 'claude-web' | 'claude-code' | 'claude-cowork';
export type Role = 'user' | 'assistant' | 'system' | 'unknown';

export type ContentBlock =
  | { type: 'text'; text: string }
  | { type: 'thinking'; text: string }
  | { type: 'tool_use'; toolUseId: string; name: string; input: unknown }
  | { type: 'tool_result'; toolUseId: string; content: unknown; isError: boolean | null }
  | {
      type: 'file_ref';
      origin: 'files' | 'files_v2' | 'attachments';
      fileId: string | null;
      name: string | null;
      mimeType: string | null;
      /** Texto extraido por Claude (`extracted_content`), si viene en la conversacion. NO es el archivo original. */
      content?: string | null;
      raw: unknown;
    }
  | { type: 'unknown'; originalType: string | null; raw: unknown };

export interface Message {
  id: string;
  parentId: string | null;
  role: Role;
  timestamp: string | null;
  blocks: ContentBlock[];
  /** Posicion en la fuente (indice de array o numero de linea). */
  sourceIndex: number;
  /** true/false si se pudo resolver la rama activa; null si es desconocido. */
  onActivePath: boolean | null;
  /** Mensaje de usuario que solo transporta resultados de herramientas. */
  toolResultOnly: boolean;
  sidechain: boolean;
  evidence: Evidence;
  /** Registro original completo, sin alterar. */
  raw: unknown;
}

export type ActivePathStatus = 'resolved' | 'fallback_source_order' | 'not_applicable';

export interface BranchPoint {
  /** Id del padre comun, o `null` para una bifurcacion en la RAIZ (varios mensajes sin padre real, p. ej. el primer prompt editado). */
  parentId: string | null;
  childIds: string[];
  activeChildId: string | null;
}

export interface Conversation {
  schemaVersion: string;
  provider: 'claude';
  surface: Surface;
  id: string;
  title: string | null;
  model: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  cwd: string | null;
  gitBranch: string | null;
  clientVersion: string | null;
  activeLeafId: string | null;
  activePath: string[];
  activePathStatus: ActivePathStatus;
  activePathEvidence: Evidence;
  branchPoints: BranchPoint[];
  /** Todos los nodos del grafo, activos o no. */
  messages: Message[];
  /** Campos de nivel superior no modelados (conservados tal cual). */
  rawEnvelope: unknown;
}

export interface ToolEvent {
  id: string;
  name: string;
  input: unknown;
  callMessageId: string | null;
  resultMessageId: string | null;
  result: { content: unknown; isError: boolean | null } | null;
  paired: boolean;
  timestamp: string | null;
  onActivePath: boolean | null;
  evidence: Evidence;
}

export type WarningSeverity = 'info' | 'warn' | 'error';

export interface Warning {
  code: string;
  message: string;
  severity: WarningSeverity;
  ref?: SourceRef;
}

export interface PreservedRecord {
  line: number | null;
  kind: 'unknown_type' | 'bookkeeping' | 'malformed';
  type: string | null;
  raw: unknown | null;
  rawText?: string;
}

/**
 * Invariante (probada en tests): inputRecords = mappedRecords + preservedRecords + malformedRecords.
 * Ningun registro de entrada puede desaparecer sin contarse.
 */
export interface ExtractionReport {
  adapter: string;
  inputRecords: number;
  mappedRecords: number;
  preservedRecords: number;
  malformedRecords: number;
  blankLines: number;
  typeCounts: Record<string, number>;
  warnings: Warning[];
}

export interface ParseResult {
  conversations: Conversation[];
  toolEvents: ToolEvent[];
  preserved: PreservedRecord[];
  report: ExtractionReport;
}
