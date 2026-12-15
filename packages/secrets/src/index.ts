/**
 * Fase 2 - Deteccion y redaccion de secretos. Modulo puro (sin DOM, red ni almacenamiento).
 * Regla de privacidad: ni los recuentos ni ningun informe llevan el valor, parte del valor ni su posicion.
 * No es un detector completo: heuristicas por patron; la revision humana sigue siendo obligatoria.
 */
export const SECRET_CATEGORIES = [
  'private_key',
  'anthropic_key',
  'openai_key',
  'aws_access_key',
  'github_token',
  'slack_token',
  'google_api_key',
  'jwt',
  'bearer_token',
  'url_credentials',
  'assignment',
] as const;
export type SecretCategory = (typeof SECRET_CATEGORIES)[number];
export type RedactionCounts = Partial<Record<SecretCategory, number>>;

export const REDACTION_PREFIX = '[REDACTED:';
export const marker = (c: SecretCategory): string => `${REDACTION_PREFIX}${c}]`;

type Counter = (c: SecretCategory) => void;

interface Rule {
  category: SecretCategory;
  re: RegExp;
  /** Sustitucion; recibe el recuento para poder conservar prefijos no secretos (clave, esquema...). */
  replace: (m: RegExpExecArray, hit: Counter) => string;
}

const whole =
  (c: SecretCategory) =>
  (_m: RegExpExecArray, hit: Counter): string => {
    hit(c);
    return marker(c);
  };

/** Un valor asignado se considera secreto si no es una palabra corriente: >=8 caracteres y al menos un digito, mayuscula o simbolo. */
/** Valores corrientes que NO son contrasenas aunque se asignen a `password=` (marcadores de posicion, tipos, estados). */
const PLACEHOLDER = /^(?:required|optional|undefined|password|passwords|string|boolean|nullable|disabled|enabled|example|changeme|redacted)$/i;
/** Clave que termina en password/passwd/pwd y valor solo-minusculas: se redacta solo con `=` o con valor entrecomillado (no en prosa tipo `password: required`). */
const plainPassword = (key: string, sep: string, quote: string, v: string): boolean =>
  /(?:password|passwd|pwd)$/i.test(key) && (sep.includes('=') || quote !== '') && v.length >= 8 && !v.startsWith(REDACTION_PREFIX) && !PLACEHOLDER.test(v);
const looksSecret = (v: string): boolean => v.length >= 8 && !v.startsWith(REDACTION_PREFIX) && /[^a-z]/.test(v);

// El orden importa: lo mas especifico primero (las marcas [REDACTED:..] ya no casan con las reglas siguientes).
const RULES: Rule[] = [
  { category: 'private_key', re: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY(?: BLOCK)?-----[\s\S]*?(?:-----END [A-Z0-9 ]*PRIVATE KEY(?: BLOCK)?-----|$)/g, replace: whole('private_key') },
  { category: 'anthropic_key', re: /\bsk-ant-[A-Za-z0-9_-]{8,}/g, replace: whole('anthropic_key') },
  { category: 'openai_key', re: /\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{20,}/g, replace: whole('openai_key') },
  { category: 'aws_access_key', re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g, replace: whole('aws_access_key') },
  { category: 'github_token', re: /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})/g, replace: whole('github_token') },
  { category: 'slack_token', re: /\bxox[abprs]-[A-Za-z0-9-]{10,}/g, replace: whole('slack_token') },
  { category: 'google_api_key', re: /\bAIza[0-9A-Za-z_-]{35}\b/g, replace: whole('google_api_key') },
  { category: 'jwt', re: /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g, replace: whole('jwt') },
  {
    category: 'bearer_token',
    re: /\b(Bearer\s+)([A-Za-z0-9._~+/=-]{16,})/gi,
    replace: (m, hit) => {
      if ((m[2] ?? '').startsWith(REDACTION_PREFIX)) return m[0];
      hit('bearer_token');
      return `${m[1] ?? ''}${marker('bearer_token')}`;
    },
  },
  {
    category: 'url_credentials',
    re: /\b([a-z][a-z0-9+.-]*:\/\/)([^\s/:@]+):([^\s/@]+)@/gi,
    replace: (m, hit) => {
      if ((m[2] ?? '').startsWith('[REDACTED') || (m[3] ?? '').startsWith(REDACTION_PREFIX)) return m[0];
      hit('url_credentials');
      return `${m[1] ?? ''}${marker('url_credentials')}@`;
    },
  },
  {
    category: 'assignment',
    re: /\b([A-Za-z0-9_.-]*(?:password|passwd|pwd|secret|token|api[_-]?key|apikey|access[_-]?key|private[_-]?key|credential)[A-Za-z0-9_.-]*)(["']?\s*[:=]\s*)(["']?)([^\s"'`,;}{()\]]{8,})/gi,
    replace: (m, hit) => {
      const value = m[4] ?? '';
      if (!looksSecret(value) && !plainPassword(m[1] ?? '', m[2] ?? '', m[3] ?? '', value)) return m[0];
      if (m.input[m.index + m[0].length] === '(') return m[0]; // llamada a funcion (getToken()), no un valor
      hit('assignment');
      return `${m[1] ?? ''}${m[2] ?? ''}${m[3] ?? ''}${marker('assignment')}`;
    },
  },
];

export interface RedactedText {
  text: string;
  counts: RedactionCounts;
  total: number;
}

export function redactText(input: string): RedactedText {
  const counts: RedactionCounts = {};
  let total = 0;
  const hit: Counter = (c) => {
    counts[c] = (counts[c] ?? 0) + 1;
    total += 1;
  };
  let text = typeof input === 'string' ? input : String(input);
  for (const rule of RULES) {
    const re = new RegExp(rule.re.source, rule.re.flags);
    let out = '';
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      out += text.slice(last, m.index) + rule.replace(m, hit);
      last = m.index + m[0].length;
      if (m[0].length === 0) re.lastIndex += 1;
    }
    text = out + text.slice(last);
  }
  return { text, counts, total };
}

/** Nombres de clave JSON cuyo valor textual se redacta siempre, sea cual sea su aspecto. */
const SENSITIVE_KEY = /^(?:password|passwd|pwd|secret|client_?secret|token|access_?token|refresh_?token|id_?token|api_?key|apikey|authorization|private_?key|access_?key|cookie|set-cookie)$/i;
const MAX_DEPTH = 64;

export function mergeCounts(into: RedactionCounts, from: RedactionCounts): void {
  for (const c of SECRET_CATEGORIES) {
    const n = from[c];
    if (n) into[c] = (into[c] ?? 0) + n;
  }
}
export const totalCount = (c: RedactionCounts): number => SECRET_CATEGORIES.reduce((a, k) => a + (c[k] ?? 0), 0);

/** Copia profunda redactada de un valor JSON. No toca la entrada. Los numeros, booleanos y null pasan tal cual. */
export function redactDeep(value: unknown): { value: unknown; counts: RedactionCounts; total: number } {
  const counts: RedactionCounts = {};
  const seen = new WeakSet<object>();
  const walk = (v: unknown, depth: number, keyName: string | null): unknown => {
    if (typeof v === 'string') {
      if (keyName !== null && SENSITIVE_KEY.test(keyName) && v.length > 0 && !v.startsWith(REDACTION_PREFIX)) {
        counts.assignment = (counts.assignment ?? 0) + 1;
        return marker('assignment');
      }
      const r = redactText(v);
      mergeCounts(counts, r.counts);
      return r.text;
    }
    if (typeof v !== 'object' || v === null) return v;
    if (seen.has(v)) return '[CIRCULAR]';
    if (depth >= MAX_DEPTH) return '[TRUNCATED:depth]';
    seen.add(v);
    try {
      if (Array.isArray(v)) return v.map((x) => walk(x, depth + 1, null));
      const out: Record<string, unknown> = {};
      for (const [k, x] of Object.entries(v)) out[k] = walk(x, depth + 1, k);
      return out;
    } finally {
      seen.delete(v);
    }
  };
  const out = walk(value, 0, null);
  return { value: out, counts, total: totalCount(counts) };
}

/** Acumulador de redacciones para un export: aplica texto o estructura y suma recuentos. */
export function createRedactor(enabled = true): {
  text: (s: string) => string;
  deep: <T>(v: T) => T;
  counts: () => RedactionCounts;
  total: () => number;
} {
  const acc: RedactionCounts = {};
  return {
    text: (s) => {
      if (!enabled) return s;
      const r = redactText(s);
      mergeCounts(acc, r.counts);
      return r.text;
    },
    deep: <T,>(v: T): T => {
      if (!enabled) return v;
      const r = redactDeep(v);
      mergeCounts(acc, r.counts);
      return r.value as T;
    },
    counts: () => ({ ...acc }),
    total: () => totalCount(acc),
  };
}
