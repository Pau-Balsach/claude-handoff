import type { BackgroundKind } from './messages';

/** Detecta el tipo de contexto de background desde su objeto global (inyectable para pruebas). */
export function detectBackgroundKind(g: Record<string, unknown>): BackgroundKind {
  const SW = g['ServiceWorkerGlobalScope'];
  if (typeof SW === 'function' && g instanceof (SW as new () => object)) return 'service_worker';
  if (typeof g['document'] !== 'undefined') return 'event_page';
  return 'unknown';
}

export interface ManifestLike {
  manifest_version?: number;
  name?: string;
  version?: string;
  permissions?: string[];
  optional_permissions?: string[];
  host_permissions?: string[];
  optional_host_permissions?: string[];
  content_scripts?: { matches?: string[] }[];
  background?: { service_worker?: string; scripts?: string[] };
  content_security_policy?: { extension_pages?: string } | string;
  browser_specific_settings?: { gecko?: { id?: string } };
}

export function declaredBackground(m: ManifestLike): 'service_worker' | 'scripts' | 'both' | 'none' {
  const sw = Boolean(m.background?.service_worker);
  const sc = Boolean(m.background?.scripts);
  return sw && sc ? 'both' : sw ? 'service_worker' : sc ? 'scripts' : 'none';
}

export function extensionPagesCsp(m: ManifestLike): string | null {
  const c = m.content_security_policy;
  if (typeof c === 'string') return c;
  return c?.extension_pages ?? null;
}
