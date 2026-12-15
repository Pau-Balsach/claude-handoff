/**
 * Motor puro de resultados y veredictos (TAREA 4A).
 * Sin DOM, sin I/O, sin red, sin almacenamiento, sin efectos secundarios.
 *
 * Utiliza exactamente LedgerSnapshot de import-ledger.ts:
 *   totalSeen, readOk, skippedSensitive, tooLarge, readError, ...
 * No inventa propiedades (no existe snapshot.counts).
 */

import type { LedgerSnapshot } from './import-ledger';

// ---------------------------------------------------------------------------
// Tipos públicos
// ---------------------------------------------------------------------------

export type CountComparisonStatus = 'unverified' | 'count_matches' | 'count_mismatch';

export type CountComparisonReason =
  | 'no_external_count'
  | 'invalid_external_count'
  | 'external_command_errors'
  | 'matched'
  | 'mismatched';

export interface CountComparisonInput {
  externalFiles?: unknown;
  externalErrors?: unknown;
  extensionSeen?: unknown;
}

export interface CountComparisonResult {
  status: CountComparisonStatus;
  reason: CountComparisonReason;
  externalFiles: number | null;
  externalErrors: number | null;
  extensionSeen: number;
  difference: number | null;
}

export interface ReadSummary {
  totalSeen: number;
  readOk: number;
  skippedSensitive: number;
  tooLarge: number;
  readError: number;
  /** Archivos no leídos con éxito = totalSeen - readOk (respeta el invariante). */
  notReadOk: number;
  /** true solo si hay archivos y todos quedaron en readOk. */
  allReadOk: boolean;
}

/**
 * Clasificación fina del veredicto automático.
 * - fail: errores de lectura o discrepancia de recuentos
 * - incomplete: hay archivos too_large (sin fail de mayor prioridad)
 * - unverified: sin recuento externo usable y sin errores de lectura
 * - info: recuentos coincidentes y lectura limpia (nunca afirma "importación completa")
 */
export type AutoVerdictKind = 'fail' | 'incomplete' | 'unverified' | 'info';

export type VerdictStatus = 'pass' | 'fail' | 'info' | 'not_run';
export type ManualVerdict = 'pass' | 'fail' | null;

export interface AutoImportVerdict {
  /** Valor usable con effectiveVerdict / UI (fail | info). */
  status: VerdictStatus;
  /** Clasificación fina según las reglas de TAREA 4A. */
  kind: AutoVerdictKind;
  detail: string;
}

export interface EffectiveVerdictResult {
  status: VerdictStatus;
  auto: VerdictStatus | null;
  manual: ManualVerdict;
  conflict: boolean;
}

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------

function toNonNegativeInt(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    return null;
  }
  return value;
}

// ---------------------------------------------------------------------------
// A. Comparación de recuentos
// ---------------------------------------------------------------------------

/**
 * Compara el recuento externo (comando) con los archivos vistos por la extensión.
 *
 * Reglas:
 * - Sin recuento externo → unverified
 * - Datos ausentes, inválidos o no numéricos → unverified
 * - Errores del comando externo > 0 → unverified
 * - Igualdad → count_matches (solo significa que los números coinciden)
 * - Diferencia → count_mismatch
 */
export function compareCounts(input?: CountComparisonInput | null): CountComparisonResult {
  const { externalFiles, externalErrors, extensionSeen } = input ?? {};
  const seen = toNonNegativeInt(extensionSeen) ?? 0;

  let parsedErrors: number | null;
  if (externalErrors === undefined || externalErrors === null) {
    parsedErrors = 0;
  } else {
    parsedErrors = toNonNegativeInt(externalErrors);
  }

  if (externalFiles === undefined || externalFiles === null) {
    return {
      status: 'unverified',
      reason: 'no_external_count',
      externalFiles: null,
      externalErrors: parsedErrors,
      extensionSeen: seen,
      difference: null,
    };
  }

  const parsedFiles = toNonNegativeInt(externalFiles);

  if (parsedFiles === null || parsedErrors === null) {
    return {
      status: 'unverified',
      reason: 'invalid_external_count',
      externalFiles: parsedFiles,
      externalErrors: parsedErrors,
      extensionSeen: seen,
      difference: null,
    };
  }

  if (parsedErrors > 0) {
    return {
      status: 'unverified',
      reason: 'external_command_errors',
      externalFiles: parsedFiles,
      externalErrors: parsedErrors,
      extensionSeen: seen,
      difference: null,
    };
  }

  const difference = seen - parsedFiles;
  if (difference === 0) {
    return {
      status: 'count_matches',
      reason: 'matched',
      externalFiles: parsedFiles,
      externalErrors: parsedErrors,
      extensionSeen: seen,
      difference: 0,
    };
  }

  return {
    status: 'count_mismatch',
    reason: 'mismatched',
    externalFiles: parsedFiles,
    externalErrors: parsedErrors,
    extensionSeen: seen,
    difference,
  };
}

export function describeCountComparison(result: CountComparisonResult): string {
  switch (result.status) {
    case 'unverified':
      if (result.reason === 'invalid_external_count') {
        return `Recuento externo no verificable (entrada invalida; detectados=${result.extensionSeen}).`;
      }
      if (result.reason === 'external_command_errors') {
        return `Recuento externo no verificable (errores del comando=${result.externalErrors}; detectados=${result.extensionSeen}).`;
      }
      return `Recuento externo sin verificar (detectados=${result.extensionSeen}).`;
    case 'count_matches':
      return `Recuento coincidente (${result.extensionSeen}/${result.externalFiles ?? 0}; errores externos=${result.externalErrors ?? 0}).`;
    case 'count_mismatch':
      return `Discrepancia de recuento: detectados=${result.extensionSeen}, esperados=${result.externalFiles ?? 0} (diferencia=${result.difference ?? 0}).`;
  }
}

// ---------------------------------------------------------------------------
// B. Resumen de lectura (campos reales de LedgerSnapshot)
// ---------------------------------------------------------------------------

/**
 * Resume el snapshot del ImportLedger.
 * Respeta el invariante: totalSeen = readOk + skippedSensitive + tooLarge + readError.
 * No incluye rutas, nombres, contenidos ni mensajes de error.
 */
export function summarizeRead(snapshot: LedgerSnapshot): ReadSummary {
  const totalSeen = snapshot.totalSeen;
  const readOk = snapshot.readOk;
  const skippedSensitive = snapshot.skippedSensitive;
  const tooLarge = snapshot.tooLarge;
  const readError = snapshot.readError;
  const notReadOk = Math.max(0, totalSeen - readOk);
  const allReadOk = totalSeen > 0 && readOk === totalSeen;

  return {
    totalSeen,
    readOk,
    skippedSensitive,
    tooLarge,
    readError,
    notReadOk,
    allReadOk,
  };
}

export function describeRead(summary: ReadSummary): string {
  const base = [
    `vistos=${summary.totalSeen}`,
    `leidos_ok=${summary.readOk}`,
    `no_leidos_ok=${summary.notReadOk}`,
    `read_error=${summary.readError}`,
    `too_large=${summary.tooLarge}`,
    `omitidos_sensibles=${summary.skippedSensitive}`,
  ].join(', ');

  if (summary.totalSeen === 0) {
    return `Sin archivos detectados (${base}).`;
  }
  if (summary.readError > 0) {
    return `Lectura con errores (${base}).`;
  }
  if (summary.tooLarge > 0) {
    return `Lectura incompleta por archivos demasiado grandes (${base}).`;
  }
  if (summary.allReadOk) {
    return `Todos los archivos vistos se leyeron correctamente (${base}).`;
  }
  return `Lectura parcial (${base}).`;
}

// ---------------------------------------------------------------------------
// C. Veredicto automático
// ---------------------------------------------------------------------------

/**
 * Prioridad (de mayor a menor gravedad):
 * 1. readError > 0            → fail
 * 2. count_mismatch           → fail
 * 3. tooLarge > 0             → incomplete (status info)
 * 4. unverified               → unverified (status info)
 * 5. count_matches + limpio   → info
 *
 * Los errores y discrepancias nunca quedan ocultos por estados menos graves.
 * Nunca se afirma "importación completa" como veredicto de éxito global.
 */
export function automaticImportVerdict(
  summary: ReadSummary,
  counts: CountComparisonResult,
): AutoImportVerdict {
  const readDesc = describeRead(summary);
  const countDesc = describeCountComparison(counts);
  const detail = `${readDesc} | ${countDesc}`;

  if (summary.readError > 0) {
    return { status: 'fail', kind: 'fail', detail };
  }

  if (counts.status === 'count_mismatch') {
    return { status: 'fail', kind: 'fail', detail };
  }

  if (summary.tooLarge > 0) {
    return { status: 'info', kind: 'incomplete', detail };
  }

  if (counts.status === 'unverified') {
    return { status: 'info', kind: 'unverified', detail };
  }

  return { status: 'info', kind: 'info', detail };
}

// ---------------------------------------------------------------------------
// D. Veredicto manual y efectivo
// ---------------------------------------------------------------------------

/**
 * Combina veredicto automático y manual.
 *
 * Regla crítica: un PASS manual NUNCA sobrescribe un FAIL automático.
 * Si hay contradicción se marca conflicto; el resultado efectivo permanece FAIL
 * cuando el automático es fail.
 *
 * Distingue:
 * - auto === null → no se ha calculado veredicto automático
 * - auto !== null → hay un resultado automático real
 */
export function effectiveVerdict(
  auto: VerdictStatus | null,
  manual: ManualVerdict,
): EffectiveVerdictResult {
  if (auto === 'fail' && manual === 'pass') {
    return {
      status: 'fail',
      auto,
      manual,
      conflict: true,
    };
  }

  const conflict =
    auto !== null &&
    manual !== null &&
    ((auto === 'pass' && manual === 'fail') ||
      (auto === 'fail' && manual === 'pass') ||
      (auto === 'info' && manual === 'fail'));

  if (manual !== null) {
    return {
      status: manual,
      auto,
      manual,
      conflict,
    };
  }

  if (auto !== null) {
    return {
      status: auto,
      auto,
      manual: null,
      conflict: false,
    };
  }

  return {
    status: 'not_run',
    auto: null,
    manual: null,
    conflict: false,
  };
}
