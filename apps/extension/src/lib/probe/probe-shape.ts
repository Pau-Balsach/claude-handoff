/**
 * TAREA 0.5 - Informe de FORMA de una respuesta de detalle de conversacion. Modulo puro.
 * Usa el parser existente (`parseClaudeWebConversation`) y despues reduce el resultado a numeros y nombres de listas
 * cerradas (ver probe-types.ts). Nada de texto, titulos, UUID, nombres de archivo ni valores libres.
 */
import { MODELED_MESSAGE_KEYS, classifyOffPath, parseClaudeWebConversation } from '@claude-handoff/adapter-claude-web';
import { isRecord } from '@claude-handoff/core';
import { ACTIVE_PATH_STATUSES, ARTIFACT_COMMANDS, FILE_REF_KEYS, BLOCK_TYPES, MESSAGE_KEYS, MODELED_BLOCK_TYPES, PROBE_SCHEMA, TOP_KEYS, VALUE_TYPES, WARNING_CODES, bucket, toolBucket, splitKeyNames, isSafeNestedName } from './probe-types';
import type { ProbeShape } from './probe-types';

type Reason = ProbeShape['partialReasons'][number];

const inc = (rec: Record<string, number>, k: string, n = 1): void => {
  rec[k] = (rec[k] ?? 0) + n;
};

/** Tipo JSON de un valor, de la lista cerrada. Nunca el valor. */
function valueType(v: unknown): (typeof VALUE_TYPES)[number] {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  const t = typeof v;
  return t === 'string' || t === 'number' || t === 'boolean' ? t : 'object';
}

/** Claves conocidas presentes (ordenadas) y cuantas claves DISTINTAS quedaron fuera de la lista (solo su numero). */
function splitKeys(keys: Iterable<string>, allowed: readonly string[]): { known: string[]; other: number } {
  const known = new Set<string>();
  const other = new Set<string>();
  for (const k of keys) (allowed.includes(k) ? known : other).add(k);
  return { known: [...known].sort(), other: other.size };
}

export function buildProbeShape(input: { detail: unknown; orgCount: number; requests: number; responseBytes: number }): ProbeShape {
  const detail = input.detail;
  const parsed = parseClaudeWebConversation({ detail });
  const report = parsed.report;
  const conv = parsed.conversations[0];

  const topEntries = isRecord(detail) ? Object.entries(detail) : [];
  const top = splitKeys(topEntries.map(([k]) => k), TOP_KEYS);
  const otherTopTypes: Record<string, number> = {};
  const otherTopNameTypes = new Map<string, string>();
  for (const [k, v] of topEntries) if (!TOP_KEYS.includes(k as (typeof TOP_KEYS)[number])) { inc(otherTopTypes, valueType(v)); otherTopNameTypes.set(k, valueType(v)); }
  const otherTopLevelKeyNames = Object.fromEntries(splitKeyNames(otherTopNameTypes.keys()).names.map((n) => [n, otherTopNameTypes.get(n) ?? 'object']));

  const rawMessages = isRecord(detail) && Array.isArray(detail['chat_messages']) ? detail['chat_messages'] : [];
  const msgKeys = new Set<string>();
  const otherMsgKeyTypes = new Map<string, Set<string>>(); // clave fuera de lista -> tipos vistos (solo en memoria, nunca sale)
  let unknownMessageKeyOccurrences = 0;
  for (const m of rawMessages) {
    if (!isRecord(m)) continue;
    for (const [k, v] of Object.entries(m)) {
      msgKeys.add(k);
      if (!MESSAGE_KEYS.includes(k as (typeof MESSAGE_KEYS)[number])) {
        unknownMessageKeyOccurrences += 1;
        const set = otherMsgKeyTypes.get(k) ?? new Set<string>();
        set.add(valueType(v));
        otherMsgKeyTypes.set(k, set);
      }
    }
  }
  const msg = splitKeys(msgKeys, MESSAGE_KEYS);
  const otherMessageKeyTypes: Record<string, number> = {};
  for (const types of otherMsgKeyTypes.values()) for (const t of types) inc(otherMessageKeyTypes, t);
  // Claves en la lista cerrada que el adaptador no modela: se conservan en raw (esperado).
  const unmodeledKnownMessageKeys = msg.known.filter((k) => !MODELED_MESSAGE_KEYS.includes(k)).length;

  const messages = { total: 0, human: 0, assistant: 0, other: 0 };
  const blockTypes: Record<string, number> = {};
  const fileRefs = { files: 0, files_v2: 0, attachments: 0, total: 0 };
  const fileRefKeys: Record<string, number> = {};
  const otherRefKeySet = new Set<string>();
  const otherRefTypes = new Map<string, Set<string>>();
  const nestedRefTypes = new Map<string, Set<string>>(); // `padre.hijo` -> tipos (solo en memoria)
  let nestedRefDropped = 0; // nombre fuera de lista -> tipos de valor (solo en memoria)
  let refsWithExtractedContent = 0;
  let refsWithUrlOrAssetHint = 0;
  let offPathTotal = 0;
  for (const m of conv?.messages ?? []) {
    messages.total += 1;
    if (m.role === 'user') messages.human += 1;
    else if (m.role === 'assistant') messages.assistant += 1;
    else messages.other += 1;
    if (m.onActivePath === false) offPathTotal += 1;
    for (const b of m.blocks) {
      if (b.type === 'file_ref') {
        fileRefs[b.origin] += 1;
        fileRefs.total += 1;
        const rawRef: unknown = b.raw;
        if (typeof rawRef === 'object' && rawRef !== null && !Array.isArray(rawRef)) {
          let hint = false;
          for (const k of Object.keys(rawRef)) {
            if ((FILE_REF_KEYS as readonly string[]).includes(k)) inc(fileRefKeys, k);
            else {
              otherRefKeySet.add(k);
              const ts = otherRefTypes.get(k) ?? new Set<string>();
              ts.add(valueType((rawRef as Record<string, unknown>)[k]));
              otherRefTypes.set(k, ts);
              const v = (rawRef as Record<string, unknown>)[k];
              if (typeof v === 'object' && v !== null && !Array.isArray(v)) {
                for (const [child, cv] of Object.entries(v as Record<string, unknown>)) {
                  const nk = `${k}.${child}`;
                  if (!isSafeNestedName(nk)) {
                    nestedRefDropped += 1;
                    continue;
                  }
                  const nts = nestedRefTypes.get(nk) ?? new Set<string>();
                  nts.add(valueType(cv));
                  nestedRefTypes.set(nk, nts);
                }
              }
            }
            if (/(_url|_asset)$/.test(k)) hint = true;
          }
          if (hint) refsWithUrlOrAssetHint += 1;
          if ('extracted_content' in rawRef) refsWithExtractedContent += 1;
        }
      } else if (b.type === 'unknown') {
        inc(blockTypes, bucket(b.originalType, BLOCK_TYPES) ?? 'other');
      } else {
        inc(blockTypes, b.type);
      }
    }
  }

  const toolUse = { total: 0, paired: 0, errors: 0, byName: {} as Record<string, number>, otherNames: [] as string[] };
  const otherToolNames = new Set<string>();
  let artifactsTool = 0;
  const artifactCommands: Record<string, number> = {};
  const artifactOps = new Map<string, number>();
  let fileCreationTools = 0;
  for (const t of parsed.toolEvents) {
    toolUse.total += 1;
    if (t.paired) toolUse.paired += 1;
    if (t.result?.isError === true) toolUse.errors += 1;
    const name = toolBucket(t.name);
    inc(toolUse.byName, name);
    if (name === 'other' && typeof t.name === 'string') otherToolNames.add(t.name.trim().toLowerCase());
    if (name === 'artifacts' || name === 'artifact') {
      artifactsTool += 1;
      const inp: unknown = t.input;
      const rec = typeof inp === 'object' && inp !== null && !Array.isArray(inp) ? (inp as Record<string, unknown>) : {};
      // Herramienta antigua: `command` + `id`. Herramienta `Artifact` (publicacion): `action` (publish por defecto) + `url`/`file_path`.
      const cmd = rec['command'] ?? rec['action'] ?? (name === 'artifact' ? 'publish' : undefined);
      inc(artifactCommands, bucket(cmd, ARTIFACT_COMMANDS) ?? 'other');
      const key = [rec['id'], rec['url'], rec['file_path']].find((x): x is string => typeof x === 'string');
      if (key !== undefined) artifactOps.set(key, (artifactOps.get(key) ?? 0) + 1); // solo en memoria: se publica el recuento, nunca la clave
    }
    if (name === 'create_file' || name === 'present_files') fileCreationTools += 1;
  }

  toolUse.otherNames = splitKeyNames(otherToolNames).names;

  const warningCodes: Record<string, number> = {};
  for (const w of report.warnings) inc(warningCodes, bucket(w.code, WARNING_CODES) ?? 'other');
  let unknownBlocks = 0;
  let unmodeledKnownBlocks = 0;
  for (const [k, n] of Object.entries(report.typeCounts)) {
    if (!k.startsWith('unknown_block:')) continue;
    unknownBlocks += n;
    const t = k.slice('unknown_block:'.length);
    // Tipo de la lista cerrada que el adaptador no mapea (p. ej. image): conservado, esperado. Un tipo MAPEADO que cae
    // en `unknown` (p. ej. text sin cadena) o un tipo fuera de lista esta mal formado o es nuevo: cuenta como senal.
    if ((BLOCK_TYPES as readonly string[]).includes(t) && t !== 'other' && !(MODELED_BLOCK_TYPES as readonly string[]).includes(t)) unmodeledKnownBlocks += n;
  }
  const invariantHolds = report.inputRecords === report.mappedRecords + report.preservedRecords + report.malformedRecords;
  const activePathStatus = bucket(conv?.activePathStatus, ACTIVE_PATH_STATUSES) ?? 'not_applicable';
  const hasErrorWarning = report.warnings.some((w) => w.severity === 'error');
  const offPath = conv ? classifyOffPath(conv) : { alternativeBranch: 0, afterLeaf: 0, detached: 0, roots: 0 };

  // `partial` solo por motivos que implican perdida de fidelidad o grafo no fiable; las claves y bloques conocidos sin
  // modelar se CONSERVAN (raw) y se informan aparte sin degradar el veredicto. Cada motivo sale en `partialReasons`.
  const partialReasons: Reason[] = [];
  if (conv) {
    if (!invariantHolds) partialReasons.push('invariant_broken');
    if (activePathStatus !== 'resolved') partialReasons.push('path_unresolved');
    if (report.malformedRecords > 0) partialReasons.push('malformed_records');
    if (unknownBlocks - unmodeledKnownBlocks > 0) partialReasons.push('unknown_blocks');
    if (unknownMessageKeyOccurrences > 0) partialReasons.push('unknown_message_keys');
    if (hasErrorWarning && activePathStatus === 'resolved') partialReasons.push('error_warnings'); // si la ruta fallo, ya consta como path_unresolved
    if (offPath.detached > 0) partialReasons.push('detached_messages');
  }
  const schemaVerdict: ProbeShape['schemaVerdict'] = !conv ? 'schema_changed' : partialReasons.length === 0 ? 'ok' : 'partial';

  return {
    schemaVerdict,
    partialReasons,
    orgCount: input.orgCount,
    requests: input.requests,
    responseBytes: input.responseBytes,
    topLevelKeys: top.known,
    otherTopLevelKeys: top.other,
    otherTopLevelKeyTypes: otherTopTypes,
    otherTopLevelKeyNames,
    messageKeys: msg.known,
    otherMessageKeys: msg.other,
    otherMessageKeyTypes,
    unmodeledKnownMessageKeys,
    messages,
    blockTypes,
    toolUse,
    fileRefs,
    artifactIndicators: { artifactsTool, fileCreationTools },
    artifactDetail: {
      commands: artifactCommands,
      distinctIds: artifactOps.size,
      idsWithSeveralOps: [...artifactOps.values()].filter((n) => n > 1).length,
      fileRefKeys,
      otherFileRefKeys: otherRefKeySet.size,
      otherFileRefKeyNames: splitKeyNames(otherRefKeySet).names,
      otherFileRefKeyNamesDropped: splitKeyNames(otherRefKeySet).dropped,
      otherFileRefNestedKeyTypes: Object.fromEntries([...nestedRefTypes.keys()].sort().slice(0, 12).map((nk) => [nk, [...(nestedRefTypes.get(nk) ?? [])].sort().join('|')])),
      otherFileRefNestedDropped: nestedRefDropped + Math.max(0, nestedRefTypes.size - 12),
      otherFileRefKeyTypes: Object.fromEntries(splitKeyNames(otherRefKeySet).names.map((n) => [n, [...(otherRefTypes.get(n) ?? [])].sort().join('|')])),
      refsWithExtractedContent,
      refsWithUrlOrAssetHint,
    },
    branching: {
      forkPoints: conv?.branchPoints.length ?? 0,
      roots: offPath.roots,
      activePathStatus,
      activePathLength: conv?.activePath.length ?? 0,
      messagesOffActivePath: offPathTotal,
      offPath: { alternativeBranch: offPath.alternativeBranch, afterLeaf: offPath.afterLeaf, detached: offPath.detached },
    },
    parser: {
      inputRecords: report.inputRecords,
      mappedRecords: report.mappedRecords,
      preservedRecords: report.preservedRecords,
      malformedRecords: report.malformedRecords,
      invariantHolds,
      unknownBlocks,
      unmodeledKnownBlocks,
      unknownMessageKeys: unknownMessageKeyOccurrences,
      warningCodes,
    },
  };
}

export { PROBE_SCHEMA };
