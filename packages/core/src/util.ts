import type { Evidence, ExtractionReport, SourceRef, Warning, WarningSeverity } from './schema';

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function str(v: unknown): string | null {
  return typeof v === 'string' ? v : null;
}

export function warn(
  code: string,
  message: string,
  severity: WarningSeverity = 'warn',
  ref?: SourceRef,
): Warning {
  return ref ? { code, message, severity, ref } : { code, message, severity };
}

export function evidence(
  certainty: Evidence['certainty'],
  method: string,
  source: SourceRef,
  note?: string,
): Evidence {
  return note === undefined ? { certainty, method, source } : { certainty, method, source, note };
}

export function emptyReport(adapter: string): ExtractionReport {
  return {
    adapter,
    inputRecords: 0,
    mappedRecords: 0,
    preservedRecords: 0,
    malformedRecords: 0,
    blankLines: 0,
    typeCounts: {},
    warnings: [],
  };
}

export function bump(counts: Record<string, number>, key: string): void {
  counts[key] = (counts[key] ?? 0) + 1;
}

/** SHA-256 en hexadecimal con Web Crypto (funciona en Node 22 y en navegadores). */
export async function sha256Hex(data: string | Uint8Array): Promise<string> {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes as BufferSource);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function byteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

export interface NormalizedPath {
  /** Ruta con separadores '/' y segmentos '.'/'..' resueltos. */
  path: string;
  /** Clave de agrupacion: en rutas tipo Windows (unidad o UNC) no distingue mayusculas. */
  key: string;
  wasRelative: boolean;
  resolvedAgainstCwd: boolean;
}

function splitDrive(p: string): { prefix: string; rest: string } {
  const drive = /^([A-Za-z]:)(\/|$)/.exec(p);
  if (drive) return { prefix: drive[1] as string, rest: p.slice(2) };
  if (p.startsWith('//')) {
    const m = /^\/\/[^/]+\/[^/]+/.exec(p);
    if (m) return { prefix: m[0], rest: p.slice(m[0].length) };
  }
  return { prefix: '', rest: p };
}

function resolveSegments(rest: string, absolute: boolean): string {
  const out: string[] = [];
  for (const seg of rest.split('/')) {
    if (seg === '' || seg === '.') continue;
    if (seg === '..') {
      if (out.length > 0 && out[out.length - 1] !== '..') out.pop();
      else if (!absolute) out.push('..');
      continue;
    }
    out.push(seg);
  }
  return out.join('/');
}

export function normalizePath(input: string, cwd?: string | null): NormalizedPath {
  const unified = input.replace(/\\/g, '/');
  let { prefix, rest } = splitDrive(unified);
  const hasDrive = prefix !== '';
  const isAbsolute = hasDrive || unified.startsWith('/');
  let resolvedAgainstCwd = false;

  if (!isAbsolute && cwd) {
    const base = normalizePath(cwd);
    const joined = `${base.path}/${unified}`;
    const again = splitDrive(joined);
    prefix = again.prefix;
    rest = again.rest;
    resolvedAgainstCwd = true;
  }

  const absolute = isAbsolute || resolvedAgainstCwd;
  const body = resolveSegments(rest, absolute);
  const path = prefix + (absolute && !prefix.startsWith('//') ? '/' : prefix.startsWith('//') ? '/' : '') + body;
  const windowsLike = prefix !== '';
  return {
    path,
    key: windowsLike ? path.toLowerCase() : path,
    wasRelative: !isAbsolute,
    resolvedAgainstCwd,
  };
}
