/**
 * TAREA 0.5 - Frontera publica de la sonda. `sanitizeProbeOutcome` RECONSTRUYE el resultado desde listas cerradas:
 * lo que llega del script de contenido (otro contexto, tratado como no fiable) nunca se copia tal cual. Claves
 * extra, textos, tipos o nombres fuera de lista se descartan o pasan a "other". Modulo puro.
 */
import {
  ACTIVE_PATH_STATUSES, ARTIFACT_COMMANDS, FILE_REF_KEYS, BLOCK_TYPES, MESSAGE_KEYS, PARTIAL_REASONS, PROBE_SCHEMA, SCHEMA_VERDICTS, TOOL_NAMES, TOP_KEYS, VALUE_TYPES, WARNING_CODES, bucket, failure, isProbeCategory, SAFE_KEY_NAME, MAX_PUBLIC_KEY_NAMES, sanitizeKeyTypes, sanitizeNestedKeyTypes } from './probe-types';
import type { ProbeOutcome, ProbeShape } from './probe-types';

const isRec = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(Math.max(Math.trunc(v), 0), 1_000_000_000) : 0);
const bool = (v: unknown): boolean => v === true;

function counts(v: unknown, list: readonly string[]): Record<string, number> {
  const out: Record<string, number> = {};
  if (!isRec(v)) return out;
  for (const [k, n] of Object.entries(v)) {
    const name = list.includes(k) ? k : list.includes('other') ? 'other' : null;
    if (name !== null) out[name] = (out[name] ?? 0) + num(n);
  }
  return out;
}
function names(v: unknown, list: readonly string[]): string[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter((x): x is string => typeof x === 'string' && list.includes(x)))].sort();
}

/** ADR-0013: solo nombres que pasan el filtro estricto; cualquier otra cosa se descarta. */
function publicKeyNames(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && SAFE_KEY_NAME.test(x)).slice(0, MAX_PUBLIC_KEY_NAMES) : [];
}

export function sanitizeProbeShape(raw: unknown): ProbeShape | null {
  if (!isRec(raw)) return null;
  const verdict = bucket(raw['schemaVerdict'], SCHEMA_VERDICTS);
  if (verdict === null || !(SCHEMA_VERDICTS as readonly unknown[]).includes(raw['schemaVerdict'])) return null;
  const m = isRec(raw['messages']) ? raw['messages'] : {};
  const t = isRec(raw['toolUse']) ? raw['toolUse'] : {};
  const f = isRec(raw['fileRefs']) ? raw['fileRefs'] : {};
  const a = isRec(raw['artifactIndicators']) ? raw['artifactIndicators'] : {};
  const d = isRec(raw['artifactDetail']) ? raw['artifactDetail'] : {};
  const b = isRec(raw['branching']) ? raw['branching'] : {};
  const p = isRec(raw['parser']) ? raw['parser'] : {};
  const off = isRec(b['offPath']) ? b['offPath'] : {};
  const status = (ACTIVE_PATH_STATUSES as readonly unknown[]).includes(b['activePathStatus']) ? (b['activePathStatus'] as ProbeShape['branching']['activePathStatus']) : 'not_applicable';
  return {
    schemaVerdict: verdict,
    partialReasons: verdict === 'partial' ? names(raw['partialReasons'], PARTIAL_REASONS) as ProbeShape['partialReasons'] : [],
    orgCount: num(raw['orgCount']),
    requests: num(raw['requests']),
    responseBytes: num(raw['responseBytes']),
    topLevelKeys: names(raw['topLevelKeys'], TOP_KEYS),
    otherTopLevelKeys: num(raw['otherTopLevelKeys']),
    otherTopLevelKeyTypes: counts(raw['otherTopLevelKeyTypes'], VALUE_TYPES),
    otherTopLevelKeyNames: sanitizeKeyTypes(raw['otherTopLevelKeyNames'], VALUE_TYPES),
    messageKeys: names(raw['messageKeys'], MESSAGE_KEYS),
    otherMessageKeys: num(raw['otherMessageKeys']),
    otherMessageKeyTypes: counts(raw['otherMessageKeyTypes'], VALUE_TYPES),
    unmodeledKnownMessageKeys: num(raw['unmodeledKnownMessageKeys']),
    messages: { total: num(m['total']), human: num(m['human']), assistant: num(m['assistant']), other: num(m['other']) },
    blockTypes: counts(raw['blockTypes'], BLOCK_TYPES),
    toolUse: { total: num(t['total']), paired: num(t['paired']), errors: num(t['errors']), byName: counts(t['byName'], TOOL_NAMES), otherNames: publicKeyNames(t['otherNames']) },
    fileRefs: { files: num(f['files']), files_v2: num(f['files_v2']), attachments: num(f['attachments']), total: num(f['total']) },
    artifactIndicators: { artifactsTool: num(a['artifactsTool']), fileCreationTools: num(a['fileCreationTools']) },
    artifactDetail: {
      commands: counts(d['commands'], ARTIFACT_COMMANDS),
      distinctIds: num(d['distinctIds']),
      idsWithSeveralOps: num(d['idsWithSeveralOps']),
      fileRefKeys: counts(d['fileRefKeys'], FILE_REF_KEYS),
      otherFileRefKeys: num(d['otherFileRefKeys']),
      otherFileRefKeyNames: publicKeyNames(d['otherFileRefKeyNames']),
      otherFileRefKeyNamesDropped: num(d['otherFileRefKeyNamesDropped']),
      otherFileRefKeyTypes: sanitizeKeyTypes(d['otherFileRefKeyTypes'], VALUE_TYPES),
      otherFileRefNestedKeyTypes: sanitizeNestedKeyTypes(d['otherFileRefNestedKeyTypes'], VALUE_TYPES),
      otherFileRefNestedDropped: num(d['otherFileRefNestedDropped']),
      refsWithExtractedContent: num(d['refsWithExtractedContent']),
      refsWithUrlOrAssetHint: num(d['refsWithUrlOrAssetHint']),
    },
    branching: {
      forkPoints: num(b['forkPoints']),
      roots: num(b['roots']),
      activePathStatus: status,
      activePathLength: num(b['activePathLength']),
      messagesOffActivePath: num(b['messagesOffActivePath']),
      offPath: { alternativeBranch: num(off['alternativeBranch']), afterLeaf: num(off['afterLeaf']), detached: num(off['detached']) },
    },
    parser: {
      inputRecords: num(p['inputRecords']),
      mappedRecords: num(p['mappedRecords']),
      preservedRecords: num(p['preservedRecords']),
      malformedRecords: num(p['malformedRecords']),
      invariantHolds: bool(p['invariantHolds']),
      unknownBlocks: num(p['unknownBlocks']),
      unmodeledKnownBlocks: num(p['unmodeledKnownBlocks']),
      unknownMessageKeys: num(p['unknownMessageKeys']),
      warningCodes: counts(p['warningCodes'], WARNING_CODES),
    },
  };
}

/** Cualquier cosa que no encaje se convierte en `content_unreachable`: nunca se propaga la respuesta ajena. */
export function sanitizeProbeOutcome(raw: unknown): ProbeOutcome {
  if (!isRec(raw)) return failure('content_unreachable');
  if (raw['ok'] === true) {
    const shape = sanitizeProbeShape(raw['shape']);
    return shape ? { schema: PROBE_SCHEMA, ok: true, shape } : failure('content_unreachable');
  }
  if (!isProbeCategory(raw['category'])) return failure('content_unreachable');
  const status = typeof raw['httpStatus'] === 'number' && raw['httpStatus'] >= 100 && raw['httpStatus'] <= 599 ? Math.trunc(raw['httpStatus']) : null;
  return failure(raw['category'], status, num(raw['requests']));
}

const CATEGORY_HINT: Record<string, string> = {
  no_chat_tab: 'Abre un chat en https://claude.ai/chat/... y vuelve a pulsar.',
  multiple_chat_tabs: 'Hay varias pestanas de chat de claude.ai: deja solo la del chat de prueba.',
  content_unreachable: 'La pestana no responde: recargala (F5) tras instalar la extension o comprueba el permiso de claude.ai.',
  permission_missing: 'El permiso del sitio claude.ai no esta concedido (en Firefox: about:addons > extension > Permisos).',
  not_logged_in: 'La sesion de claude.ai no es valida o la peticion fue rechazada (401/403).',
  not_found: 'El servidor no encontro el chat o la organizacion (404).',
  rate_limited: 'Limite de peticiones (429). No se reintenta solo: espera y pulsa de nuevo.',
  blocked_by_csp: 'La politica de seguridad de la pagina bloqueo la peticion del script de contenido.',
  schema_changed: 'La respuesta no tiene la forma esperada (o no es JSON valido).',
  network_error: 'Fallo de red o respuesta no satisfactoria.',
  timeout: 'Tiempo de espera agotado.',
  too_large: 'La respuesta supera el limite de lectura (no recuperada).',
  guard_rejected: 'La guardia de la sonda rechazo la peticion (lista cerrada de URL o presupuesto).',
};

/** Texto de pantalla: solo numeros y nombres de listas cerradas. */
export function describeProbeOutcome(o: ProbeOutcome): string {
  if (!o.ok) return `FALLO categoria=${o.category}${o.httpStatus !== null ? ` http=${o.httpStatus}` : ''} peticiones=${o.requests}. ${CATEGORY_HINT[o.category] ?? ''}`.trim();
  const s = o.shape;
  const rec = (r: Record<string, number>): string => Object.entries(r).map(([k, n]) => `${k}=${n}`).join(' ') || '(ninguno)';
  return [
    `veredicto de esquema: ${s.schemaVerdict}${s.schemaVerdict === 'partial' ? ` (motivos: ${s.partialReasons.join(', ') || '(ninguno)'})` : ''} | peticiones=${s.requests} organizaciones=${s.orgCount} bytes=${s.responseBytes}`,
    `mensajes: total=${s.messages.total} human=${s.messages.human} assistant=${s.messages.assistant} otros=${s.messages.other}`,
    `rama: bifurcaciones=${s.branching.forkPoints} raices=${s.branching.roots} ruta_activa=${s.branching.activePathStatus}(${s.branching.activePathLength}) fuera_de_ruta=${s.branching.messagesOffActivePath} (rama_alternativa=${s.branching.offPath.alternativeBranch} posterior_a_hoja=${s.branching.offPath.afterLeaf} desconectados=${s.branching.offPath.detached})`,
    `bloques: ${rec(s.blockTypes)}`,
    `herramientas: total=${s.toolUse.total} emparejadas=${s.toolUse.paired} errores=${s.toolUse.errors} | ${rec(s.toolUse.byName)} | herramientas_no_reconocidas: ${s.toolUse.otherNames.join(', ') || '(ninguna)'}`,
    `referencias de archivos: files=${s.fileRefs.files} files_v2=${s.fileRefs.files_v2} attachments=${s.fileRefs.attachments}`,
    `indicios de artefactos (INFERIDO): herramienta_artifacts=${s.artifactIndicators.artifactsTool} creacion_de_archivos=${s.artifactIndicators.fileCreationTools}`,
    `detalle de artefactos (INFERIDO): comandos: ${rec(s.artifactDetail.commands)} | ids_distintos=${s.artifactDetail.distinctIds} ids_con_varias_operaciones=${s.artifactDetail.idsWithSeveralOps} | claves de referencias de archivo: ${rec(s.artifactDetail.fileRefKeys)} (+${s.artifactDetail.otherFileRefKeys} fuera de lista; nombres: ${s.artifactDetail.otherFileRefKeyNames.map((n) => `${n}:${s.artifactDetail.otherFileRefKeyTypes[n] ?? '?'}`).join(', ') || '(ninguno)'}; no publicados: ${s.artifactDetail.otherFileRefKeyNamesDropped}; anidadas: ${Object.entries(s.artifactDetail.otherFileRefNestedKeyTypes).map(([k, t]) => `${k}:${t}`).join(', ') || '(ninguna)'}; anidadas no publicadas: ${s.artifactDetail.otherFileRefNestedDropped}) con_contenido_extraido=${s.artifactDetail.refsWithExtractedContent} con_indicio_de_url_o_asset=${s.artifactDetail.refsWithUrlOrAssetHint}`,
    `claves: nivel_superior=${s.topLevelKeys.length}(+${s.otherTopLevelKeys} fuera de lista; tipos: ${rec(s.otherTopLevelKeyTypes)}; nombres: ${Object.entries(s.otherTopLevelKeyNames).map(([k, t]) => `${k}:${t}`).join(', ') || '(ninguno)'}) mensaje=${s.messageKeys.length}(+${s.otherMessageKeys} fuera de lista; tipos: ${rec(s.otherMessageKeyTypes)}; conocidas_sin_modelar=${s.unmodeledKnownMessageKeys})`,
    `parser: entrada=${s.parser.inputRecords} mapeados=${s.parser.mappedRecords} conservados=${s.parser.preservedRecords} malformados=${s.parser.malformedRecords} invariante=${s.parser.invariantHolds ? 'ok' : 'ROTO'} bloques_sin_mapear=${s.parser.unknownBlocks}(conocidos=${s.parser.unmodeledKnownBlocks}) claves_de_mensaje_fuera_de_lista=${s.parser.unknownMessageKeys} avisos: ${rec(s.parser.warningCodes)}`,
  ].join('\n');
}
