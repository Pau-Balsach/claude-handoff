/**
 * Fase 2 (basica) - CONTINUAR.md y prompt de continuacion. Modulo puro y determinista.
 * PRIVACIDAD: solo numeros, enumeraciones cerradas y marcas de tiempo validadas. Ninguna cadena de la fuente
 * (contenido, titulo, nombre, ruta, id, nombre de herramienta, metodo de evidencia) se copia a la salida.
 * Una guarda final (`findUnsafeCategories`) rechaza la salida si aparece un UUID, una ruta o un secreto.
 */
import type { Conversation, Message, ParseResult } from '@claude-handoff/core';
import { EXPORT_FORMAT, buildExport } from '@claude-handoff/export';
import type { ExportBundle, ExportManifest, ExportOptions, NotRecoveredCode } from '@claude-handoff/export';
import { redactText } from '@claude-handoff/secrets';
import { reconstructFiles } from '@claude-handoff/file-engine';
import type { FileTimeline } from '@claude-handoff/file-engine';
import { rankAll } from '@claude-handoff/version-engine';
import type { Status, VersionRanking, VersionSignals } from '@claude-handoff/version-engine';

export const HANDOFF_FORMAT = 'claude-handoff-continuity/1';
export const HANDOFF_FILES = ['CONTINUAR.md', 'PROMPT_CONTINUACION.txt'] as const;

export class HandoffError extends Error {
  constructor(readonly code: 'unsafe_output' | 'reserved_name') {
    super(code);
    this.name = 'HandoffError';
  }
}

export type UnsafeCategory = 'uuid' | 'windows_path' | 'unc_path' | 'unix_path' | 'secret';
const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
const WIN_PATH_RE = /(?<![A-Za-z0-9])[A-Za-z]:[\\/]/;
const UNC_RE = /\\\\[^\s\\]+\\/;
const UNIX_PATH_RE = /(?:^|[\s"'(=])(?:~\/|\/(?:Users|home|root|var|etc|tmp|mnt|opt|usr|private|Volumes)\/)/;

/** Categorias (cerradas) de dato no permitido en la salida del handoff. Nunca devuelve el valor ni su posicion. */
export function findUnsafeCategories(text: string): UnsafeCategory[] {
  const out: UnsafeCategory[] = [];
  if (UUID_RE.test(text)) out.push('uuid');
  if (WIN_PATH_RE.test(text)) out.push('windows_path');
  if (UNC_RE.test(text)) out.push('unc_path');
  if (UNIX_PATH_RE.test(text)) out.push('unix_path');
  if (redactText(text).total > 0) out.push('secret');
  return out;
}

const SURFACE: Record<Conversation['surface'], string> = {
  'claude-web': 'Claude web (claude.ai)',
  'claude-code': 'Claude Code (sesion .jsonl)',
  'claude-cowork': 'Claude Cowork (sesion local)',
};
const CERTAINTY: Record<Conversation['activePathEvidence']['certainty'], string> = {
  confirmed: 'CONFIRMADA',
  inferred: 'INFERIDA',
  unknown: 'DESCONOCIDA',
  unrecoverable: 'NO RECUPERABLE',
};
const ROLE: Record<Message['role'], string> = { user: 'usuario', assistant: 'Claude', system: 'sistema', unknown: 'desconocido' };

/** Descripcion fija de cada codigo cerrado. `Record<NotRecoveredCode, ...>`: anadir un codigo sin describirlo no compila. */
export const NOT_RECOVERED_TEXT: Record<NotRecoveredCode, string> = {
  attachments_not_downloaded: 'Los archivos ORIGINALES de los adjuntos NO se descargaron. Si Claude extrajo su texto, esta en `files/uploads/` (texto extraido, no el original); si no, solo consta la referencia.',
  tool_calls_without_result: 'Hay llamadas a herramientas sin resultado recuperado (sesion interrumpida o resultado no exportado). No se infiere ningun resultado.',
  active_path_unresolved: 'La rama activa NO se pudo resolver: no se puede afirmar cual es la rama que el usuario veia.',
  blocks_kept_raw_only: 'Hay bloques de contenido no modelados: se conservan integros en conversation/source-original.json, sin interpretar.',
  records_preserved_unmapped: 'Hay registros de la fuente que no se pudieron mapear: se conservan sin interpretar.',
  records_malformed: 'Hay registros malformados en la fuente: se contaron y no se pudieron leer.',
  messages_without_timestamp: 'Hay mensajes sin marca de tiempo: el orden temporal entre ellos es desconocido.',
  session_files_not_exported: 'Los archivos de la sesion (entradas y salidas) solo se inventariaron: su contenido NO esta en este paquete.',
  side_files_unread: 'Hay ficheros laterales (subagentes, resultados de herramientas) detectados y no leidos.',
  files_skipped_sensitive: 'Hay ficheros con nombre sensible que NO se leyeron (por diseno).',
  files_too_large: 'Hay ficheros por encima del limite de lectura que NO se leyeron.',
  files_read_error: 'Hay ficheros que dieron error de lectura y no se recuperaron.',
  sessions_without_transcript: 'Hay sesiones detectadas sin transcript legible: no hay historial para ellas.',
};

export interface HandoffState {
  surface: Conversation['surface'];
  activePathStatus: Conversation['activePathStatus'];
  messages: number;
  toolEvents: number;
  toolEventsUnpaired: number;
  lastEntryRole: Message['role'] | null;
  lastEntryTimestamp: string | null;
  /** INFERIDO: la ultima entrada deja trabajo posiblemente interrumpido. */
  /** null: no se analizaron versiones de archivos. */
  fileVersions: FileVersionSummary | null;
  possibleInterruption: ('last_entry_is_user' | 'last_assistant_entry_has_unpaired_tool_call' | 'last_assistant_entry_ends_without_text' | 'unpaired_tool_calls')[];
}
/** Solo recuentos: ninguna ruta, nombre ni id sale de aqui. */
export interface FileVersionSummary {
  files: number;
  versions: number;
  current: Record<Status, number>;
  final: Record<Status, number>;
  requiresReview: number;
  possibleDeletions: number;
  opaqueMutations: number;
}

export function summarizeRankings(rankings: VersionRanking[], extra: { versions: number; possibleDeletions: number; opaqueMutations: number }): FileVersionSummary {
  const zero = (): Record<Status, number> => ({ determined: 0, ambiguous: 0, undetermined: 0 });
  const sum: FileVersionSummary = { files: rankings.length, versions: extra.versions, current: zero(), final: zero(), requiresReview: 0, possibleDeletions: extra.possibleDeletions, opaqueMutations: extra.opaqueMutations };
  for (const r of rankings) {
    sum.current[r.currentStatus]++;
    sum.final[r.finalStatus]++;
    if (r.requiresReview) sum.requiresReview++;
  }
  return sum;
}

export interface HandoffBundle {
  files: Record<(typeof HANDOFF_FILES)[number], string>;
  state: HandoffState;
}
export interface HandoffOptions {
  /** Marca de tiempo de generacion (ISO 8601 UTC). Si falta o no tiene ese formato, se declara "no registrada". */
  generatedAt?: string;
  /** Resumen del motor de versiones (recuentos). Si falta, se declara NO DETERMINADO. */
  fileVersions?: FileVersionSummary;
  /**
   * Incluye en CONTINUAR.md (seccion 2b) texto LITERAL del historial: primer y ultimos mensajes del usuario, ultima respuesta de Claude,
   * nombres de archivo y ultimos comandos de shell. Por defecto false (solo recuentos). Con `redact` (por defecto true) se enmascaran secretos.
   */
  includeContent?: boolean;
  /** Nombres (tal como los da Claude) de los adjuntos cuyo original se descargo y va en `originales/`. */
  downloadedOriginals?: string[];
  /** Indica que el paquete lleva `ACCION_INTERRUMPIDA.md` (se enlaza desde la seccion 3). */
  interruptedActionsFile?: boolean;
  redact?: boolean;
  /** Archivos reconstruidos (nombres y estados), para la seccion 2b. */
  files?: HandoffFileEntry[];
}
/** Un archivo reconstruido, tal como se lista en CONTINUAR.md (seccion 2b). */
export interface HandoffFileEntry {
  name: string;
  versions: number;
  /** Ruta DENTRO del paquete de la version actual recomendada (null si no hay contenido exportado). */
  currentFile: string | null;
  currentStatus: Status;
  finalStatus: Status;
  requiresReview: boolean;
}

const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/;
const isoOrNull = (v: string | null | undefined): string | null => (typeof v === 'string' && ISO_RE.test(v) ? v : null);

function lastEntry(conv: Conversation): Message | null {
  if (conv.activePathStatus === 'resolved' && conv.activePath.length > 0) {
    const id = conv.activePath[conv.activePath.length - 1];
    return conv.messages.find((m) => m.id === id) ?? null;
  }
  // Rama sin resolver: "ultima" solo significa ultima en el orden de la fuente.
  return conv.messages.reduce<Message | null>((a, m) => (a === null || m.sourceIndex > a.sourceIndex ? m : a), null);
}

function analyze(parse: ParseResult, conv: Conversation, fileVersions: FileVersionSummary | null): HandoffState {
  const last = lastEntry(conv);
  const unpairedIds = new Set(parse.toolEvents.filter((t) => !t.paired).map((t) => t.id));
  const possibleInterruption: HandoffState['possibleInterruption'] = [];
  if (last?.role === 'user' && !last.toolResultOnly) possibleInterruption.push('last_entry_is_user');
  if (last?.role === 'assistant' && last.blocks.some((b) => b.type === 'tool_use' && unpairedIds.has(b.toolUseId))) possibleInterruption.push('last_assistant_entry_has_unpaired_tool_call');
  // La ultima respuesta de Claude usa herramientas y termina sin texto final (p. ej. se corto por limite de contexto con las herramientas ya ejecutadas).
  const lastBlock = last?.blocks[last.blocks.length - 1];
  if (last?.role === 'assistant' && lastBlock !== undefined && lastBlock.type !== 'text' && last.blocks.some((b) => b.type === 'tool_use')) possibleInterruption.push('last_assistant_entry_ends_without_text');
  if (unpairedIds.size > 0) possibleInterruption.push('unpaired_tool_calls');
  return {
    surface: conv.surface,
    activePathStatus: conv.activePathStatus,
    messages: conv.messages.length,
    toolEvents: parse.toolEvents.length,
    toolEventsUnpaired: unpairedIds.size,
    lastEntryRole: last?.role ?? null,
    lastEntryTimestamp: isoOrNull(last?.timestamp),
    fileVersions,
    possibleInterruption,
  };
}

const INTERRUPTION_TEXT: Record<HandoffState['possibleInterruption'][number], string> = {
  last_entry_is_user: 'La ultima entrada es del usuario: la respuesta pudo quedar sin generar o sin exportar.',
  last_assistant_entry_has_unpaired_tool_call: 'La ultima respuesta de Claude contiene una llamada a herramienta sin resultado: pudo quedar interrumpida a mitad de una accion.',
  last_assistant_entry_ends_without_text: 'La ultima respuesta de Claude usa herramientas y termina sin texto final: la tarea pudo cortarse (limite de contexto o de uso) justo despues de ejecutar acciones. Revisa los ultimos comandos y la ultima peticion del usuario.',
  unpaired_tool_calls: 'Hay llamadas a herramientas sin resultado en alguna parte de la conversacion (ver conversation/tool-events.jsonl, campo paired=false).',
};

function fileVersionsBlock(f: FileVersionSummary | null): string[] {
  if (f === null) return ['- Versiones de archivos: NO ANALIZADAS en esta exportacion (NO DETERMINADO). No se asume que el archivo mas reciente sea el definitivo.'];
  if (f.files === 0) return ['- No se detectaron escrituras ni ediciones de archivos reconstruibles en las herramientas. Eso NO prueba que no existan archivos (ver codigos de no recuperado).'];
  const st = (r: Record<Status, number>): string => `${r.determined} determinada(s), ${r.ambiguous} AMBIGUA(S), ${r.undetermined} no determinada(s)`;
  return [
    `- Archivos con operaciones reconstruidas: ${f.files}; versiones (una por operacion, ninguna descartada): ${f.versions}.`,
    `- Version ACTUAL (INFERIDA por replay de las operaciones): ${st(f.current)}.`,
    `- Version FINAL (solo CONFIRMADA si Claude o el usuario la marcaron de forma explicita; ser la mas reciente no basta): ${st(f.final)}.`,
    `- Archivos que requieren revision humana: ${f.requiresReview}. Posibles borrados (heuristica de shell, INFERIDO): ${f.possibleDeletions}. Mutaciones de shell opacas (mv, cp, sed -i, redirecciones...; su efecto no se reconstruye): ${f.opaqueMutations}.`,
    '- Sin un resumen del contenido, los archivos finales NO estan identificados por nombre aqui: se deducen de `HISTORIAL_COMPLETO.md`. Los marcados AMBIGUA o no determinada deben confirmarse con el usuario.',
  ];
}

const PACKAGE_FILES: [string, string][] = [
  ['CONTINUAR.md', 'este documento (estado, limites y, si se incluyo, texto literal clave)'],
  ['PROMPT_CONTINUACION.txt', 'prompt para pegar en la conversacion nueva'],
  ['HISTORIAL_COMPLETO.md', 'transcripcion legible (rama activa + mensajes fuera de ella); lo mismo en .txt'],
  ['conversation/messages.jsonl', 'TODOS los mensajes normalizados, con onActivePath'],
  ['conversation/branches.json', 'rama activa, evidencia y bifurcaciones'],
  ['conversation/tool-events.jsonl', 'llamadas a herramientas (comandos incluidos) y sus resultados, con paired'],
  ['conversation/source-original.json', 'registros originales y campos no modelados'],
  ['export-manifest.json', 'recuentos, codigos de no recuperado y hash de cada fichero'],
  ['hashes.sha256', 'sumas SHA-256 de todos los ficheros del paquete'],
];

function statusBlock(m: ExportManifest, s: HandoffState): string[] {
  const c = m.counts;
  return [
    `- Superficie de origen: ${SURFACE[s.surface]}.`,
    `- Mensajes: ${c.messages} (en la rama activa: ${c.onActivePath}; fuera de ella: ${c.offActivePath}; rama desconocida: ${c.pathUnknown}). Puntos de bifurcacion: ${c.branchPoints}.`,
    `- Llamadas a herramientas: ${c.toolEvents} (sin resultado: ${c.toolEventsUnpaired}).`,
    `- Referencias a archivos: ${c.fileRefs}. Bloques no modelados: ${c.unknownBlocks}.`,
    `- Registros de la fuente: entrada ${m.extraction.inputRecords}, mapeados ${m.extraction.mappedRecords}, conservados sin mapear ${m.extraction.preservedRecords}, malformados ${m.extraction.malformedRecords}.`,
    `- Redaccion de secretos ${m.redaction.enabled ? `ACTIVADA (${m.redaction.total} coincidencias)` : 'DESACTIVADA'}.`,
  ];
}

const flat = (c: unknown): string => {
  if (typeof c === 'string') return c;
  if (Array.isArray(c)) return c.map(flat).join('\n');
  if (typeof c === 'object' && c !== null) {
    const r = c as Record<string, unknown>;
    return flat(r['text'] ?? r['content'] ?? '');
  }
  return '';
};

/**
 * Acciones de la ultima respuesta de Claude (la interrumpida): para cada herramienta, la PETICION completa (comando de shell/PowerShell, codigo
 * de create_file/str_replace, etc.) y su RESULTADO. Sin acciones en esa respuesta, las ultimas 5 de la rama activa. null si no hay ninguna.
 */
export function interruptedActions(parse: ParseResult, conv: Conversation | undefined, redact: boolean): string | null {
  if (!conv) return null;
  const red = (t: string): string => (redact ? redactText(t).text : t);
  const byId = new Map(conv.messages.map((m) => [m.id, m]));
  const path: Message[] = conv.activePathStatus === 'resolved'
    ? conv.activePath.map((id) => byId.get(id)).filter((m): m is Message => m !== undefined)
    : [...conv.messages].sort((a, b) => a.sourceIndex - b.sourceIndex);
  const last = [...path].reverse().find((m) => m.role === 'assistant');
  const ids = new Set((last?.blocks ?? []).flatMap((b) => (b.type === 'tool_use' ? [b.toolUseId] : [])));
  let events = parse.toolEvents.filter((t) => t.onActivePath !== false && ids.has(t.id));
  let scope = 'de la ultima respuesta de Claude (la interrumpida)';
  if (events.length === 0) {
    events = parse.toolEvents.filter((t) => t.onActivePath !== false).slice(-5);
    scope = 'las ultimas 5 de la rama activa (la ultima respuesta no usa herramientas)';
  }
  if (events.length === 0) return null;
  const fence = '~~~~~~';
  const block = (t: string, n: number): string[] => [fence, red(t.length > n ? `${t.slice(0, n)}\n[...recortado a ${n} caracteres: completo en conversation/tool-events.jsonl]` : t).replace(/~{6,}/g, '~~~~~'), fence];
  const out: string[] = [
    '# Accion interrumpida: peticion y resultado de las herramientas (CONFIRMADO: copiado del historial)',
    '',
    `Acciones ${scope}: ${events.length}. NO ejecutar nada sin revisarlo. Sirve para ver que codigo se estaba creando o modificando y reanudarlo.`,
    '**CUIDADO:** estas acciones pudieron EJECUTARSE ya, enteras o a medias, aunque aparezcan con error o sin resultado. Si tienen efectos fuera del chat (editar o borrar documentos, enviar mensajes, escribir en servicios), COMPRUEBA primero el estado actual del recurso y pregunta al usuario: repetirlas puede duplicar el resultado.',
    '',
  ];
  events.forEach((e, i) => {
    const inp = typeof e.input === 'object' && e.input !== null ? (e.input as Record<string, unknown>) : {};
    const cmd = typeof inp['command'] === 'string' ? inp['command'] : null;
    const res = e.result ? flat(e.result.content) : '';
    out.push(`## Accion ${i + 1}: ${e.name}${e.result?.isError === true ? '  [ERROR]' : ''}${e.paired ? '' : '  [SIN RESULTADO: la accion pudo quedar a medias]'}`, '', 'Peticion (completa):', '', ...block(cmd ?? JSON.stringify(e.input, null, 2), 40000), '', 'Resultado:', '', ...(e.paired ? block(res === '' ? '(vacio)' : res, 8000) : ['(sin resultado)']), '');
  });
  return out.join('\n');
}

/**
 * Recorte "inteligente" de un texto largo: la prosa se acorta, pero los bloques de codigo (```...```) se conservan enteros
 * (hasta `limit * 2` caracteres cada uno), porque el codigo mostrado en el chat puede no existir en ningun archivo reconstruido.
 */
export function clipKeepingCode(text: string, limit: number): string {
  if (text.length <= limit) return text;
  const prose = Math.max(300, Math.floor(limit / 3));
  const codeMax = limit * 2;
  const out: string[] = [];
  let last = 0;
  const clipProse = (p: string): string => (p.length > prose ? `${p.slice(0, prose)} [...texto recortado]` : p);
  for (const m of text.matchAll(/```[\s\S]*?```/g)) {
    const at = m.index ?? 0;
    out.push(clipProse(text.slice(last, at)));
    const code = m[0];
    out.push(code.length > codeMax ? `${code.slice(0, codeMax)}\n[...codigo recortado a ${codeMax} caracteres: completo en HISTORIAL_COMPLETO.md]\n\`\`\`` : code);
    last = at + code.length;
  }
  out.push(clipProse(text.slice(last)));
  return out.join('');
}

/** Historial COMPACTO para PAQUETE_UNICO: texto de usuario y de Claude, sin razonamiento ni salidas de herramientas (el completo va en HISTORIAL_COMPLETO.md). */
export function compactHistory(conv: Conversation | undefined, redact: boolean, budgetBytes = 100 * 1024): string {
  if (!conv) return '(sin conversacion)';
  const red = (t: string): string => (redact ? redactText(t).text : t);
  const byId = new Map(conv.messages.map((m) => [m.id, m]));
  const path: Message[] = conv.activePathStatus === 'resolved'
    ? conv.activePath.map((id) => byId.get(id)).filter((m): m is Message => m !== undefined)
    : [...conv.messages].sort((a, b) => a.sourceIndex - b.sourceIndex);
  const render = (limit: number): string => {
    const out: string[] = [];
    let n = 0;
    let omittedResults = 0;
    for (const m of path) {
      const lines: string[] = [];
      for (const b of m.blocks) {
        if (b.type === 'text' && b.text.trim() !== '') lines.push(red(clipKeepingCode(b.text, limit)));
        else if (b.type === 'tool_use') {
          const cmd = typeof b.input === 'object' && b.input !== null && typeof (b.input as Record<string, unknown>)['command'] === 'string' ? ` ${red(String((b.input as Record<string, unknown>)['command']).replace(/\s+/g, ' ').slice(0, 160))}` : '';
          lines.push(`[herramienta ${b.name}${cmd}]`);
        } else if (b.type === 'tool_result') omittedResults += 1;
        else if (b.type === 'file_ref') lines.push(`[adjunto: ${red(b.name ?? 'sin nombre')}]`);
      }
      if (lines.length === 0) continue;
      n += 1;
      out.push(`### #${n} ${m.role === 'user' ? 'Usuario' : 'Claude'}`, '', ...lines, '');
    }
    if (omittedResults > 0) out.push(`(${omittedResults} resultados de herramientas omitidos en esta version compacta; estan en HISTORIAL_COMPLETO.md y conversation/tool-events.jsonl)`, '');
    return out.join('\n');
  };
  let text = '';
  for (const limit of [8000, 3000, 1200, 500]) {
    text = render(limit);
    if (new TextEncoder().encode(text).length <= budgetBytes) break;
  }
  return text;
}

const clip = (t: string, n: number): string => (t.length > n ? `${t.slice(0, n)}\n[...recortado: el texto completo esta en HISTORIAL_COMPLETO.md]` : t);
const quote = (t: string): string => t.split('\n').map((l) => `> ${l}`).join('\n');
const STATUS_TEXT: Record<Status, string> = { determined: 'determinada', ambiguous: 'AMBIGUA (confirmar con el usuario)', undetermined: 'no determinada' };

function textOf(m: Message): string {
  return m.blocks.map((b) => (b.type === 'text' ? b.text : '')).filter((t) => t.trim() !== '').join('\n').trim();
}

/** Seccion 2b: texto LITERAL del historial (CONFIRMADO: copiado, no resumido). Los secretos se enmascaran si `redact` no es false. */
function contentBlock(parse: ParseResult, conv: Conversation, options: HandoffOptions): string[] {
  const red = (t: string): string => (options.redact === false ? t : redactText(t).text);
  const byId = new Map(conv.messages.map((m) => [m.id, m]));
  const path: Message[] = conv.activePathStatus === 'resolved'
    ? conv.activePath.map((id) => byId.get(id)).filter((m): m is Message => m !== undefined)
    : [...conv.messages].sort((a, b) => a.sourceIndex - b.sourceIndex);
  const users = path.filter((m) => m.role === 'user' && !m.toolResultOnly && textOf(m) !== '');
  const lastAssistant = [...path].reverse().find((m) => m.role === 'assistant' && textOf(m) !== '');
  const out: string[] = [
    '## 2b. Contenido literal extraido del historial (CONFIRMADO: copiado tal cual, no resumido)',
    '',
    `Procede de ${conv.activePathStatus === 'resolved' ? 'la rama activa' : 'el orden de la fuente (rama activa no resuelta)'}. Lo que Claude o tu deduzcais a partir de esto es INFERIDO.`,
    '',
  ];
  const first = users[0];
  out.push('### Primer mensaje del usuario (objetivo original, tal como se escribio)', '', first ? quote(red(clip(textOf(first), 2000))) : '> (no hay mensajes de usuario con texto en la ruta)', '');
  const lastUsers = users.slice(-3);
  if (users.length > 1) {
    out.push(`### Ultimos ${lastUsers.length} mensajes del usuario (de mas antiguo a mas reciente)`, '');
    for (const m of lastUsers) out.push(quote(red(clip(textOf(m), 1200))), '');
  }
  if (lastAssistant) out.push('### Ultima respuesta de Claude con texto', '', quote(red(clip(textOf(lastAssistant), 1500))), '');
  if (options.files && options.files.length > 0) {
    out.push('### Archivos reconstruidos', '');
    for (const f of options.files) {
      out.push(`- \`${red(f.name)}\`: ${f.versions} version(es). Actual: ${STATUS_TEXT[f.currentStatus]}${f.currentFile ? ` -> \`${f.currentFile}\`` : ''}. Final: ${STATUS_TEXT[f.finalStatus]}.${f.requiresReview ? ' REQUIERE REVISION.' : ''}`);
    }
    out.push('', 'Ninguna version se descarta: el resto esta en `files/versions/`. Que la actual sea la mas reciente NO prueba que sea la definitiva.', '');
  }
  const refs = conv.messages.flatMap((m) => m.blocks.flatMap((b) => (b.type === 'file_ref' ? [b] : [])));
  if (refs.length > 0) {
    out.push(`### Adjuntos del usuario (${refs.length} referencia(s); un adjunto sin texto extraido ni descarga NO esta en el paquete)`, '');
    for (const r of refs) {
      const rawRec = typeof r.raw === 'object' && r.raw !== null ? (r.raw as Record<string, unknown>) : {};
      const size = typeof rawRec['size_bytes'] === 'number' ? rawRec['size_bytes'] : typeof rawRec['file_size'] === 'number' ? rawRec['file_size'] : null;
      out.push(`- \`${red(typeof r.name === 'string' && r.name.trim() !== '' ? r.name : 'texto pegado (sin nombre)')}\`${size !== null ? ` (${size} bytes)` : ''}: ${(options.downloadedOriginals ?? []).includes(r.name ?? '\u0000') ? 'ORIGINAL descargado, en `originales/`' : ''}${(options.downloadedOriginals ?? []).includes(r.name ?? '\u0000') && r.content ? '; ' : ''}${r.content ? 'con texto extraido por Claude (en `files/uploads/`)' : (options.downloadedOriginals ?? []).includes(r.name ?? '\u0000') ? '' : 'SIN texto extraido y SIN original: no esta en el paquete'}.`);
    }
    out.push('', 'Los marcados SIN original hay que volver a subirlos a mano a la conversacion nueva. Los de `originales/` se adjuntan desde esa carpeta (`PAQUETE_UNICO.md` no incluye binarios).', '');
  }
  const cmds = parse.toolEvents
    .filter((t) => t.onActivePath !== false && /^(bash(_tool)?|powershell|pwsh|shell|cmd|terminal)$/i.test(t.name) && typeof t.input === 'object' && t.input !== null && typeof (t.input as Record<string, unknown>)['command'] === 'string')
    .map((t) => ({ cmd: (t.input as { command: string }).command, err: t.result?.isError === true, unpaired: !t.paired }));
  if (cmds.length > 0) {
    const shown = cmds.slice(-20);
    out.push(`### Ultimos ${shown.length} comandos de shell (de ${cmds.length}; NO ejecutar sin revisar)`, '', '~~~text');
    shown.forEach((c, i) => out.push(`${i + 1}. ${red(clip(c.cmd, 300)).replace(/~~~/g, '~ ~ ~')}${c.err ? '   [ERROR]' : ''}${c.unpaired ? '   [SIN RESULTADO]' : ''}`));
    out.push('~~~', '');
  }
  return out;
}

export function buildHandoff(parse: ParseResult, manifest: ExportManifest, options: HandoffOptions = {}): HandoffBundle {
  const conv = parse.conversations[0];
  if (!conv) throw new HandoffError('unsafe_output'); // sin conversacion no hay estado que describir (el exportador ya habria fallado antes)
  const state = analyze(parse, conv, options.fileVersions ?? null);
  const generated = isoOrNull(options.generatedAt);
  const resolved = state.activePathStatus === 'resolved';
  const status = statusBlock(manifest, state);

  const lastLine = state.lastEntryRole === null ? 'no hay ninguna entrada' : `${ROLE[state.lastEntryRole]}${state.lastEntryTimestamp ? `, ${state.lastEntryTimestamp}` : ', marca de tiempo desconocida'}${resolved ? '' : ' (en el orden de la fuente: la rama activa no esta resuelta)'}`;
  const pathLine = resolved
    ? `Rama activa RESUELTA. Certeza: ${CERTAINTY[conv.activePathEvidence.certainty]}.`
    : `Rama activa NO RESUELTA (${state.activePathStatus}). Certeza: ${CERTAINTY[conv.activePathEvidence.certainty]}. No se puede afirmar cual es la rama que el usuario veia.`;
  const notRec = manifest.notRecovered.length ? manifest.notRecovered.map((c) => `- \`${c}\`: ${NOT_RECOVERED_TEXT[c]}`) : ['- Ninguno declarado por el exportador (no es una garantia de integridad: ver "No determinado").'];
  const interruption = state.possibleInterruption.length ? state.possibleInterruption.map((k) => `- (INFERIDO) ${INTERRUPTION_TEXT[k]}`) : ['- Ningun indicio automatico de interrupcion. Eso NO prueba que el trabajo este terminado.'];
  if (state.possibleInterruption.length > 0 && options.interruptedActionsFile === true) interruption.push('- Las acciones de la ultima respuesta de Claude (comandos o codigo COMPLETO y su resultado) estan en `ACCION_INTERRUMPIDA.md` (y en la seccion E de `PAQUETE_UNICO.md`): sirven para ver que codigo se estaba creando o modificando y reanudarlo.');

  // Aviso: si el primer mensaje del usuario es un prompt de continuacion o adjunta paquetes previos, probablemente se exporto el chat equivocado.
  const firstUserMsg = [...conv.messages].sort((x, y) => x.sourceIndex - y.sourceIndex).find((m) => m.role === 'user');
  const looksLikeContinuation = firstUserMsg !== undefined && (
    /continuar un proyecto que empece en otra conversacion|PROMPT_CONTINUACION|PAQUETE_UNICO|CONTINUAR\.md/i.test(textOf(firstUserMsg)) ||
    firstUserMsg.blocks.some((b) => b.type === 'file_ref' && /^(PROMPT_CONTINUACION|CONTINUAR|PAQUETE_UNICO|HISTORIAL_COMPLETO)/i.test(b.name ?? ''))
  );
  const continuationWarning = looksLikeContinuation
    ? ['> AVISO: el primer mensaje de esta conversacion parece ser un prompt de continuacion con un paquete adjunto. Este paquete describe el chat de CONTINUACION, no el trabajo original. Si querias exportar el trabajo, abre el chat original y exporta ese.', '']
    : [];

  const mk = (cb: string[]): string => [
    '# CONTINUAR - estado de continuidad del proyecto',
    '',
    `Formato: ${HANDOFF_FORMAT} (exportacion ${EXPORT_FORMAT}). Generado: ${generated ?? 'marca de tiempo no registrada'}.`,
    '',
    cb.length > 0
      ? '> Este documento incluye en la seccion 2b texto LITERAL copiado del historial (primer y ultimos mensajes del usuario, ultima respuesta de Claude, nombres de archivo y comandos), con secretos enmascarados si la redaccion esta activa. El resto son recuentos, estados y codigos. El contenido completo esta en `HISTORIAL_COMPLETO.md` y en `conversation/`.'
      : '> Este documento NO contiene el contenido de la conversacion: ni textos, ni titulos, ni nombres de archivo, ni rutas, ni identificadores, ni secretos. Solo recuentos, estados y codigos. El contenido esta en `HISTORIAL_COMPLETO.md` y en `conversation/`.',
    '',
    ...continuationWarning,
    '## 1. Como continuar en otra cuenta',
    '',
    '1. Abre una conversacion NUEVA en la otra cuenta de Claude.',
    '2. Adjunta, como minimo, `CONTINUAR.md`, `HISTORIAL_COMPLETO.md` y `conversation/tool-events.jsonl` (los demas ficheros son la copia completa y verificable).',
    '   Si el chat nuevo dice que no ve el contenido de algun adjunto, adjunta SOLO `PAQUETE_UNICO.md`: junta prompt, CONTINUAR.md, historial y la version actual de cada archivo en un unico fichero.',
    ...(options.includeContent === true && (options.files ?? []).some((f) => f.currentFile)
      ? [
          `   Para continuar el trabajo sobre los archivos, adjunta tambien sus versiones actuales: ${(options.files ?? []).flatMap((f) => (f.currentFile ? [`\`${f.currentFile}\``] : [])).join(', ')}.`,
          '   Si existe la carpeta `originales/` (imagenes y otros adjuntos descargados), adjunta lo que necesites de ella.',
        ]
      : []),
    '3. Pega el contenido de `PROMPT_CONTINUACION.txt` como primer mensaje.',
    '4. Revisa el paquete antes de compartirlo: la redaccion de secretos es heuristica y no garantiza encontrarlos todos.',
    '',
    '## 2. Estado reconstruido (CONFIRMADO por el exportador)',
    '',
    ...status,
    `- ${pathLine}`,
    `- Ultima entrada (${resolved ? 'de la rama activa' : 'orden de la fuente'}): ${lastLine}.`,
    '',
    ...cb,
    '## 3. Posible trabajo interrumpido (INFERIDO, no confirmado)',
    '',
    ...interruption,
    '',
    '## 4. No recuperado (lista cerrada de codigos)',
    '',
    ...notRec,
    '',
    '## 5. Archivos y versiones (recuentos)',
    '',
    ...fileVersionsBlock(state.fileVersions),
    '',
    '## 6. No determinado por este paquete (DESCONOCIDO)',
    '',
    'Sin leer el contenido no se puede ni se debe afirmar nada de lo siguiente. Deducelo de `HISTORIAL_COMPLETO.md`, marca cada afirmacion como confirmada / inferida / desconocida y confirmalo con el usuario:',
    '',
    '- Objetivo original y contexto general.',
    '- Decisiones tecnicas, arquitectura y tecnologias.',
    '- Estructura de archivos, nombres de los archivos finales e incompletos (los recuentos de la seccion 5 no los identifican; no se asume que el mas reciente sea el definitivo).',
    cb.length > 0 ? '- Comandos ejecutados: la seccion 2b lista los ultimos; el detalle completo esta en `conversation/tool-events.jsonl`.' : '- Comandos ejecutados: estan en `conversation/tool-events.jsonl`; no se resumen aqui.',
    '- Errores encontrados y soluciones aplicadas.',
    '- Tareas pendientes y proximo paso recomendado.',
    '',
    '## 7. Contenido del paquete',
    '',
    ...PACKAGE_FILES.map(([p, d]) => `- \`${p}\`: ${d}.`),
    '',
    'Integridad: cada fichero tiene su SHA-256 en `hashes.sha256`; `export-manifest.json` repite los de todos los demas (el suyo solo consta en `hashes.sha256`).',
    '',
  ].join('\n');
  const cb = options.includeContent === true ? contentBlock(parse, conv, options) : [];
  const md = mk(cb);
  const mdGuard = mk(cb.length > 0 ? ['(seccion 2b omitida en la comprobacion de seguridad)'] : []);

  const prompt = [
    'Voy a continuar un proyecto que empece en otra conversacion de Claude (otra cuenta). Te adjunto un paquete de exportacion local. Lee los ficheros en este orden:',
    cb.length > 0
      ? '1. CONTINUAR.md (estado, primer y ultimos mensajes, archivos y comandos en la seccion 2b, lo no recuperado y lo no determinado).'
      : '1. CONTINUAR.md (estado, lo no recuperado y lo no determinado).',
    '2. HISTORIAL_COMPLETO.md (la conversacion; primero la rama activa, despues los mensajes fuera de ella, que tambien cuentan).',
    '3. conversation/tool-events.jsonl (comandos y herramientas con su resultado; paired=false significa sin resultado).',
    ...(options.includeContent === true && (options.files ?? []).some((f) => f.currentFile)
      ? ['4. Las versiones actuales de los archivos reconstruidos (carpeta files/versions/) y, si existe, lo que necesites de originales/. Sin ellas solo conoceras los cambios por el historial.']
      : []),
    '',
    'Estado declarado por el exportador:',
    ...status,
    ...fileVersionsBlock(state.fileVersions),
    `- ${pathLine}`,
    `- Codigos de no recuperado: ${manifest.notRecovered.length ? manifest.notRecovered.join(', ') : '(ninguno)'}.`,
    '',
    'Reglas:',
    '- Distingue siempre entre informacion CONFIRMADA (aparece literalmente en el paquete), INFERIDA (la deduces tu: dilo), DESCONOCIDA y NO RECUPERADA.',
    '- No inventes contenido, comandos, archivos ni resultados. Si algo falta, dimelo.',
    '- No asumas que el archivo mas reciente es el definitivo: si hay varias versiones de un archivo, enumeralas y explica en que te basas; si no puedes decidirlo, marcalo como ambiguo.',
    '- Los secretos aparecen como [REDACTED:categoria]. No intentes reconstruirlos ni me pidas que los pegue en el chat; si necesitas un valor, dime donde configurarlo.',
    '- Las llamadas sin resultado y la ultima entrada pueden ser trabajo interrumpido: comprueba su estado conmigo antes de repetir ninguna accion.',
    '- Antes de repetir o reanudar una accion con efectos FUERA del chat (editar o borrar documentos, enviar mensajes, escribir en servicios externos), lee el estado ACTUAL del recurso: esa accion pudo ejecutarse ya, entera o a medias (aunque figure con error), y repetirla puede duplicar o romper el resultado. Pregunta antes de modificar.',
    '',
    'Primera tarea (no ejecutes nada todavia):',
    '1. Resume en una pagina el objetivo, el estado actual y lo pendiente, marcando cada afirmacion como confirmada / inferida / desconocida.',
    '2. Lista lo que no has podido determinar.',
    '3. Propon el siguiente paso y espera mi confirmacion.',
    '',
  ].join('\n');

  const files = { 'CONTINUAR.md': md, 'PROMPT_CONTINUACION.txt': prompt } as const;
  // La seccion 2b lleva texto del usuario (rutas, nombres): se redacta y no pasa por la guarda de rutas; el resto si.
  for (const text of [mdGuard, prompt]) if (findUnsafeCategories(text).length > 0) throw new HandoffError('unsafe_output');
  return { files: { ...files }, state };
}

/**
 * Paquete completo: exportacion + CONTINUAR.md + prompt, con los dos ficheros dentro de manifiesto y hashes.
 * Se exporta dos veces: la primera da el manifiesto que el handoff resume; la segunda incorpora los ficheros nuevos.
 */
export interface HandoffPackageOptions extends ExportOptions {
  /** Senales explicitas por versionId (Claude marco como final, el usuario acepto...). Sin ellas no hay version final. */
  versionSignals?: Record<string, VersionSignals>;
  /** Directorio de trabajo para resolver rutas relativas (INFERIDO). */
  cwd?: string | null;
  /** Incluir texto literal clave en CONTINUAR.md (ver HandoffOptions.includeContent). Por defecto false. */
  includeContent?: boolean;
  /** Nombres de adjuntos cuyo original va en `originales/` (ver HandoffOptions.downloadedOriginals). */
  downloadedOriginals?: string[];
}

const MAX_VERSION_FILES = 1000; // cada version puede tener ademas copia en final/: cabe siempre en MAX_EXTRA_FILES
const safeName = (p: string): string => ((p.split(/[\\/]/).pop() ?? '').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^\.+/, '_').slice(0, 60) || 'sin-nombre');

/** Solo el nombre del fichero: el indice no lleva rutas absolutas del equipo ni del entorno de origen. */
const fileName = (p: string): string => (p.split(/[\\/]/).pop() ?? '') || 'sin-nombre';

/** Versiones reconstruidas -> ficheros del paquete. Nunca se sobrescribe: una ruta por version (`.txt` para que nada sea ejecutable). */
function versionFiles(timelines: FileTimeline[], rankings: VersionRanking[], pathById: Map<string, string> = new Map()): Record<string, string> {
  const out: Record<string, string> = {};
  const index: Record<string, unknown>[] = [];
  let written = 0;
  timelines.forEach((t, i) => {
    const dir = `files/versions/${String(i + 1).padStart(3, '0')}-${safeName(t.displayPath)}`;
    const finalId = rankings[i]?.finalStatus === 'determined' ? rankings[i]?.recommendedFinal : null;
    for (const v of t.versions) {
      let path: string | null = null;
      let reason: string | null = null;
      if (v.content === null) reason = `sin_contenido_${v.state}`;
      else if (written >= MAX_VERSION_FILES) reason = 'limite_de_ficheros';
      else {
        path = `${dir}/v${String(v.seq).padStart(3, '0')}-${(v.sha256 ?? 'sinhash').slice(0, 8)}.txt`;
        out[path] = v.content;
        pathById.set(v.versionId, path);
        written += 1;
        if (finalId === v.versionId) out[`files/final/${String(i + 1).padStart(3, '0')}-${safeName(t.displayPath)}.txt`] = v.content;
      }
      index.push({ file: fileName(t.displayPath), seq: v.seq, operation: v.operation, state: v.state, applied: v.applied, sha256: v.sha256, bytes: v.bytes, sourceEventId: v.sourceEventId, timestamp: v.timestamp, exportedAs: path, notExportedReason: reason, isFinal: finalId === v.versionId });
    }
  });
  if (index.length > 0) out['files/INDICE_ARCHIVOS.json'] = JSON.stringify({ note: 'Una entrada por operacion; ninguna version se descarta. `final/` solo existe si Claude o el usuario marcaron la final de forma explicita.', versions: index }, null, 2) + '\n';
  return out;
}

export async function buildHandoffPackage(parse: ParseResult, options: HandoffPackageOptions = {}): Promise<ExportBundle & { handoff: HandoffState }> {
  const { versionSignals, cwd, includeContent, downloadedOriginals, ...exportOptions } = options;
  for (const name of [...HANDOFF_FILES, 'PAQUETE_UNICO.md', 'ACCION_INTERRUMPIDA.md']) if (exportOptions.extraFiles && name in exportOptions.extraFiles) throw new HandoffError('reserved_name');
  const fe = await reconstructFiles(parse.toolEvents, { cwd: cwd ?? null });
  const rankings = rankAll(fe.timelines, versionSignals ?? {});
  const fileVersions = summarizeRankings(rankings, {
    versions: fe.stats.versions,
    possibleDeletions: fe.timelines.reduce((n, t) => n + t.possibleDeletions.length, 0),
    opaqueMutations: fe.stats.opaqueMutations,
  });
  const base = await buildExport(parse, exportOptions);
  const pathById = new Map<string, string>();
  const vFiles = versionFiles(fe.timelines, rankings, pathById);
  const entries: HandoffFileEntry[] = fe.timelines.map((t, i) => {
    const cur = rankings[i]?.recommendedCurrent ?? null;
    return {
      name: (t.displayPath.split(/[\\/]/).pop() ?? '') || 'sin-nombre',
      versions: t.versions.length,
      currentFile: cur ? pathById.get(cur) ?? null : null,
      currentStatus: rankings[i]?.currentStatus ?? 'undetermined',
      finalStatus: rankings[i]?.finalStatus ?? 'undetermined',
      requiresReview: rankings[i]?.requiresReview ?? false,
    };
  });
  const handoffOptions: HandoffOptions = {
    fileVersions,
    includeContent: includeContent === true,
    downloadedOriginals: downloadedOriginals ?? [],
    redact: exportOptions.redact !== false,
    files: entries,
    ...(exportOptions.generatedAt === undefined ? {} : { generatedAt: exportOptions.generatedAt }),
  };
  let h = buildHandoff(parse, base.manifest, handoffOptions);
  // Con indicios de interrupcion: fichero con las peticiones completas y resultados de las ultimas acciones (codigo creado o modificado).
  const actions = includeContent === true && h.state.possibleInterruption.length > 0 ? interruptedActions(parse, parse.conversations[0], exportOptions.redact !== false) : null;
  if (actions !== null) h = buildHandoff(parse, base.manifest, { ...handoffOptions, interruptedActionsFile: true });
  // Fichero UNICO autosuficiente: claude.ai a veces recibe varios adjuntos sin su contenido. Este solo lleva todo lo imprescindible.
  const baseText = (name: string): string => {
    const f = (base.files as Record<string, unknown>)[name];
    return typeof f === 'string' ? f : f instanceof Uint8Array ? new TextDecoder().decode(f) : '';
  };
  const fence = '~~~~~~';
  const currentBlocks = fe.timelines.flatMap((t, i) => {
    const cur = rankings[i]?.recommendedCurrent;
    const v = cur ? t.versions.find((x) => x.versionId === cur) : undefined;
    return v ? [`### ${(t.displayPath.split(/[\\/]/).pop() ?? '') || 'sin-nombre'} (version actual, INFERIDA por replay)`, '', fence, ((v.content ?? '').length > 20000 ? `${(v.content ?? '').slice(0, 20000)}\n[...recortado a 20000 caracteres: el archivo completo esta en files/versions/]` : (v.content ?? '')).replace(/~{6,}/g, '~~~~~'), fence, ''] : [];
  });
  const single = [
    '# PAQUETE UNICO DE CONTINUIDAD (todo en un solo fichero)',
    '',
    'Este fichero junta, en este orden: A) el prompt de continuacion, B) CONTINUAR.md, C) historial COMPACTO, D) la version actual de cada archivo reconstruido y, si se detecto una interrupcion, E) las peticiones completas y resultados de la ultima accion. Si falta alguna parte, dimelo. No incluye `tool-events.jsonl` ni los binarios de `originales/`.',
    '',
    '---',
    '## A. PROMPT DE CONTINUACION',
    '',
    h.files['PROMPT_CONTINUACION.txt'],
    '---',
    '## B. CONTINUAR.md',
    '',
    h.files['CONTINUAR.md'],
    '---',
    '## C. HISTORIAL COMPACTO',
    '',
    '(Version COMPACTA: texto de usuario y de Claude y una linea por herramienta; sin razonamiento ni salidas de herramientas. La completa esta en `HISTORIAL_COMPLETO.md`.)',
    '',
    compactHistory(parse.conversations[0], exportOptions.redact !== false),
    ...(currentBlocks.length > 0 ? ['---', '## D. ARCHIVOS ACTUALES RECONSTRUIDOS', '', ...currentBlocks] : []),
    ...(actions !== null ? ['---', '## E. ACCION INTERRUMPIDA (peticiones completas y resultados)', '', actions] : []),
  ].join('\n');
  const final = await buildExport(parse, { ...exportOptions, extraFiles: { ...(exportOptions.extraFiles ?? {}), ...vFiles, ...h.files, 'PAQUETE_UNICO.md': single, ...(actions !== null ? { 'ACCION_INTERRUMPIDA.md': actions } : {}) } });
  return { ...final, handoff: h.state };
}
