/**
 * Fase 3 - Exportacion de un chat de claude.ai (conversacion ya leida por el script de contenido). Modulo puro y local:
 * parsea, construye el paquete de continuidad (historial, herramientas, texto de adjuntos, CONTINUAR.md, prompt) y lo
 * empaqueta en un ZIP determinista. No hace red ni usa storage.
 */
import { zipSync } from 'fflate';
import { buildDeliveryLayout } from './delivery';
import { sha256Hex } from '@claude-handoff/core';
import { parseClaudeWebConversation } from '@claude-handoff/adapter-claude-web';
import { ExportError } from '@claude-handoff/export';
import type { NotRecoveredCode } from '@claude-handoff/export';
import { buildHandoffPackage } from '@claude-handoff/handoff';
import type { VersionSignalsInput } from './export-panel';

export interface WebExportOptions {
  redact?: boolean;
  versionSignals?: VersionSignalsInput;
  /** Originales descargados (ADR-0014). Binarios tal cual; no se escanean en busca de secretos. */
  originals?: { fileName: string | null; bytes: Uint8Array }[];
  /** Descargas fallidas por categoria cerrada (sin nombres). */
  originalsFailed?: Record<string, number>;
}
export interface WebExport {
  zip: Uint8Array;
  zipName: string;
  prompt: string;
  summary: { files: number; messages: number; uploadsExtractedText: number; fileRefs: number; redactionTotal: number; redactionEnabled: boolean; notRecovered: NotRecoveredCode[]; zipBytes: number; zipSha256: string; originals: { downloaded: number; bytes: number; failed: Record<string, number> } };
}
export class WebExportError extends Error {
  constructor(readonly code: 'nothing_to_export') {
    super(code);
    this.name = 'WebExportError';
  }
}

const ROOT = 'claude-handoff-chat-web';
const MTIME = new Date(Date.UTC(2026, 0, 1));
const enc = (s: string): Uint8Array => new TextEncoder().encode(s);

export async function buildWebChatExport(detail: unknown, options: WebExportOptions = {}): Promise<WebExport> {
  const parse = parseClaudeWebConversation({ detail });
  let bundle;
  try {
    bundle = await buildHandoffPackage(parse, { redact: options.redact !== false, includeContent: true, downloadedOriginals: (options.originals ?? []).flatMap((o) => (o.fileName ? [o.fileName] : [])), ...(options.versionSignals ? { versionSignals: options.versionSignals } : {}) });
  } catch (e) {
    if (e instanceof ExportError && e.code === 'no_conversation') throw new WebExportError('nothing_to_export');
    throw e;
  }
  const textFiles: Record<string, Uint8Array> = {};
  for (const k of Object.keys(bundle.files).sort()) textFiles[k] = enc(bundle.files[k] as string);
  const originals = options.originals ?? [];
  const originalFiles: Record<string, Uint8Array> = {};
  const originalsIndex: Record<string, unknown>[] = [];
  let originalsBytes = 0;
  for (const [i, o] of originals.entries()) {
    const name = `${String(i + 1).padStart(3, '0')}-${(o.fileName ?? 'sin-nombre').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^\.+/, '_').slice(0, 80) || 'sin-nombre'}`;
    originalFiles[name] = o.bytes;
    originalsBytes += o.bytes.byteLength;
    originalsIndex.push({ file: name, bytes: o.bytes.byteLength, sha256: await sha256Hex(o.bytes), scanned: false });
  }
  if (originals.length > 0) {
    originalFiles['INDICE.json'] = enc(JSON.stringify({ formatVersion: 'claude-handoff-web-originals/1', note: 'Binarios copiados tal cual; no se escanean en busca de secretos. Sin ids ni rutas de origen.', files: originalsIndex }, null, 2) + '\n');
  }
  const m = bundle.manifest;
  const have = new Set((options.originals ?? []).flatMap((o) => (o.fileName ? [o.fileName] : [])));
  const attachments = (parse.conversations[0]?.messages ?? []).flatMap((msg) => msg.blocks.flatMap((b) => (b.type === 'file_ref' ? [{ name: typeof b.name === 'string' && b.name.trim() !== '' ? b.name : 'texto pegado (sin nombre)', hasText: Boolean(b.content), hasOriginal: have.has(typeof b.name === 'string' ? b.name : '\u0000') }] : [])));
  const layout = buildDeliveryLayout({ files: textFiles, originals: originalFiles, attachments, messages: m.counts.messages });
  const input: Record<string, [Uint8Array, { mtime: Date; level: 6 }]> = {};
  for (const k of Object.keys(layout).sort()) input[`${ROOT}/${k}`] = [layout[k]!, { mtime: MTIME, level: 6 }];
  const zip = zipSync(input);
  return {
    zip,
    zipName: `${ROOT}.zip`,
    prompt: bundle.files['PROMPT_CONTINUACION.txt'] ?? '',
    summary: {
      files: Object.keys(bundle.files).length,
      messages: m.counts.messages,
      uploadsExtractedText: m.counts.uploadsExtractedText,
      fileRefs: m.counts.fileRefs,
      redactionTotal: m.redaction.total,
      redactionEnabled: m.redaction.enabled,
      notRecovered: m.notRecovered,
      zipBytes: zip.length,
      zipSha256: await sha256Hex(zip),
      originals: { downloaded: originals.length, bytes: originalsBytes, failed: options.originalsFailed ?? {} },
    },
  };
}

export function describeWebExport(s: WebExport['summary']): string {
  return [
    `Chat exportado: mensajes=${s.messages} ficheros=${s.files} zip=${s.zipBytes} bytes sha256=${s.zipSha256}`,
    `adjuntos: referencias=${s.fileRefs} con_texto_extraido=${s.uploadsExtractedText} | originales descargados=${s.originals.downloaded} (${s.originals.bytes} bytes) fallidos: ${Object.entries(s.originals.failed).map(([k, n]) => `${k}=${n}`).join(', ') || '(ninguno)'}`,
    `redaccion de secretos: ${s.redactionEnabled ? 'activa' : 'DESACTIVADA'} (${s.redactionTotal} ocultados)`,
    `no recuperado: ${s.notRecovered.join(', ') || '(ninguno)'}`,
  ].join('\n');
}
