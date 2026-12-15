import type { CoworkParseResult, TranscriptOverlap } from '@claude-handoff/adapter-claude-cowork';

/** Resumen SIN rutas ni contenido (apto para pegar en informes). */
export interface ImportSummary {
  sessions: number;
  sessionIds: string[];
  auditRecords: number;
  overlap: TranscriptOverlap | null;
  skippedSensitive: number;
  unassigned: number;
  filesInventoried: number;
  totalFilesSeen: number;
  notReadByUi: number;
}

export function summarize(r: CoworkParseResult, notReadByUi: number, totalFilesSeen: number): ImportSummary {
  return {
    sessions: r.sessions.length,
    sessionIds: r.sessions.map((s) => s.sessionId),
    auditRecords: r.sessions.reduce((n, s) => n + (s.audit?.records ?? 0), 0),
    overlap: r.sessions[0]?.overlap ?? null,
    skippedSensitive: r.sessions.reduce((n, s) => n + s.skippedSensitive.length, 0),
    unassigned: r.unassigned.length,
    filesInventoried: r.sessions.reduce((n, s) => n + s.files.length, 0),
    totalFilesSeen,
    notReadByUi,
  };
}

/** Valores esperados al seleccionar fixtures/synthetic/claude-cowork/tree (9 ficheros). */
export const SYNTHETIC_EXPECTED: ImportSummary = {
  sessions: 1,
  sessionIds: ['local_s1'],
  auditRecords: 5,
  overlap: { auditUserTexts: 2, transcriptUserTexts: 1, matched: 1, onlyInAudit: 1, onlyInTranscript: 0 },
  skippedSensitive: 2,
  unassigned: 1,
  filesInventoried: 2,
  totalFilesSeen: 9,
  notReadByUi: 2,
};

export interface SyntheticCheck { name: string; expected: unknown; actual: unknown; pass: boolean }
export interface SyntheticComparison { applicable: boolean; pass: boolean; checks: SyntheticCheck[] }

export function compareWithSynthetic(s: ImportSummary): SyntheticComparison {
  const applicable = s.sessionIds.length === 1 && s.sessionIds[0] === 'local_s1';
  if (!applicable) return { applicable: false, pass: false, checks: [] };
  const checks: SyntheticCheck[] = (Object.keys(SYNTHETIC_EXPECTED) as (keyof ImportSummary)[]).map((k) => ({
    name: k,
    expected: SYNTHETIC_EXPECTED[k],
    actual: s[k],
    pass: JSON.stringify(SYNTHETIC_EXPECTED[k]) === JSON.stringify(s[k]),
  }));
  return { applicable, pass: checks.every((c) => c.pass), checks };
}

/**
 * TAREA 6.1 (regla de privacidad 2.5 de R-RUTAS): version PUBLICA del resumen, la unica que se muestra o se exporta.
 * Los identificadores de sesion de una carpeta real no salen de la memoria de la pagina: solo se conservan cuando la
 * comparacion identifica el fixture SINTETICO (`local_s1`, dato inventado). En cualquier otro caso `sessionIds` se
 * vacia; `sessions` sigue indicando cuantas sesiones se vieron. No muta la entrada y mantiene la forma del contrato.
 */
export function toPublicImportSummary(s: ImportSummary, c: SyntheticComparison): ImportSummary {
  return { ...s, sessionIds: c.applicable ? [...s.sessionIds] : [] };
}
