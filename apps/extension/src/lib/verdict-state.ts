/**
 * Estado de veredictos T06 (TAREA 4B).
 * Módulo puro: sin DOM, sin red, sin almacenamiento, sin efectos secundarios.
 * Integra el motor de TAREA 4A (import-results) con reglas de fixture y persistencia.
 */

import type { LedgerSnapshot } from './import-ledger';
import { verifyLedgerInvariant } from './import-ledger';
import {
  automaticImportVerdict,
  compareCounts,
  effectiveVerdict,
  summarizeRead,
  type AutoVerdictKind,
  type CountComparisonResult,
  type ManualVerdict,
  type VerdictStatus,
} from './import-results';
import type { SyntheticComparison } from './summary';
import type { TestStatus } from './report';

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------

export type AutoAxis = 'fail' | 'info' | null;
export type AutoKindAxis = AutoVerdictKind | null;

/** Ejes de T06 en memoria (no se exportan al JSON público). */
export interface T06Axes {
  auto: AutoAxis;
  autoKind: AutoKindAxis;
  autoDetail: string | null;
  manual: ManualVerdict;
  legacy: boolean;
}

/** Registro persistido de T06 (incluye campos nuevos). */
export interface StoredT06 {
  id: string;
  status: TestStatus;
  detail: string;
  note: string;
  auto: AutoAxis;
  autoKind: AutoKindAxis;
  autoDetail: string | null;
  manual: ManualVerdict;
  legacy: boolean;
}

export interface ComposeT06Input {
  ledger: LedgerSnapshot;
  comparison: SyntheticComparison;
  totalSeen: number;
  /** Solo para pruebas: permite inyectar counts con externalFiles. */
  counts?: CountComparisonResult;
}

export interface ApplyManualResult {
  axes: T06Axes;
  rejected: boolean;
}

export interface RestoreT06Result {
  axes: T06Axes;
  status: TestStatus;
  detail: string;
  note: string;
  discarded: boolean;
  warning: string | null;
}

// ---------------------------------------------------------------------------
// Frases fijas para detail exportable (sin contadores, sin rutas)
// ---------------------------------------------------------------------------

const DETAIL_FAIL_READ = 'Fallo automatico de importacion';
const DETAIL_INCOMPLETE = 'Importacion incompleta: hay archivos demasiado grandes sin leer';
const DETAIL_UNVERIFIED = 'Importacion sin verificar: no hay recuento externo';
const DETAIL_INFO = 'Recuentos coincidentes y lectura limpia; no demuestra importacion completa';
const DETAIL_DEFENSIVE = 'Fallo automatico de importacion';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export function emptyT06Axes(): T06Axes {
  return {
    auto: null,
    autoKind: null,
    autoDetail: null,
    manual: null,
    legacy: false,
  };
}

function isTestStatus(v: unknown): v is TestStatus {
  return v === 'pass' || v === 'fail' || v === 'info' || v === 'not_run' || v === 'n_a';
}

function isAutoAxis(v: unknown): v is AutoAxis {
  return v === 'fail' || v === 'info' || v === null;
}

function isAutoKind(v: unknown): v is AutoKindAxis {
  return (
    v === 'fail' ||
    v === 'incomplete' ||
    v === 'unverified' ||
    v === 'info' ||
    v === null
  );
}

function isManual(v: unknown): v is ManualVerdict {
  return v === 'pass' || v === 'fail' || v === null;
}

function autoTripleOk(auto: AutoAxis, kind: AutoKindAxis, detail: string | null): boolean {
  const allNull = auto === null && kind === null && detail === null;
  const allSet = auto !== null && kind !== null && detail !== null;
  if (!allNull && !allSet) return false;
  if (auto === 'fail' && kind !== 'fail') return false;
  if (auto === 'info' && kind !== 'incomplete' && kind !== 'unverified' && kind !== 'info') return false;
  return true;
}

// ---------------------------------------------------------------------------
// Composición del automático
// ---------------------------------------------------------------------------

/**
 * Calcula el veredicto automático de T06.
 * Prioridad:
 * 1. fixtureFail | readError | count_mismatch | invariante roto → fail
 * 2. tooLarge → incomplete
 * 3. unverified (sin recuento externo) → unverified
 * 4. limpio + counts match → info
 * auto nunca es pass.
 */
export function composeT06Auto(input: ComposeT06Input): T06Axes {
  const { ledger, comparison, totalSeen } = input;

  // E1: invariante
  if (!verifyLedgerInvariant(ledger) || ledger.totalSeen !== totalSeen) {
    return failedT06Auto('invariant');
  }

  const summary = summarizeRead(ledger);
  const counts =
    input.counts ??
    compareCounts({
      extensionSeen: summary.totalSeen,
    });
  const engine = automaticImportVerdict(summary, counts);
  const fixtureFail = comparison.applicable && !comparison.pass;

  // Prioridad 1: FAIL
  if (fixtureFail || engine.kind === 'fail' || summary.readError > 0 || counts.status === 'count_mismatch') {
    let detail: string;
    if (fixtureFail) {
      const keys = comparison.checks.filter((c) => !c.pass).map((c) => c.name);
      detail = keys.length > 0 ? `Discrepancias: ${keys.join(', ')}` : DETAIL_FAIL_READ;
    } else {
      detail = DETAIL_FAIL_READ;
    }
    return {
      auto: 'fail',
      autoKind: 'fail',
      autoDetail: detail,
      manual: null,
      legacy: false,
    };
  }

  // Prioridad 2: INCOMPLETE
  if (engine.kind === 'incomplete' || summary.tooLarge > 0) {
    return {
      auto: 'info',
      autoKind: 'incomplete',
      autoDetail: DETAIL_INCOMPLETE,
      manual: null,
      legacy: false,
    };
  }

  // Prioridad 3: UNVERIFIED
  if (engine.kind === 'unverified' || counts.status === 'unverified') {
    return {
      auto: 'info',
      autoKind: 'unverified',
      autoDetail: DETAIL_UNVERIFIED,
      manual: null,
      legacy: false,
    };
  }

  // Prioridad 4: INFO (recuentos coincidentes + lectura limpia)
  return {
    auto: 'info',
    autoKind: 'info',
    autoDetail: DETAIL_INFO,
    manual: null,
    legacy: false,
  };
}

/** FAIL defensivo (invariante, excepción, etc.). */
export function failedT06Auto(_reason?: string): T06Axes {
  return {
    auto: 'fail',
    autoKind: 'fail',
    autoDetail: DETAIL_DEFENSIVE,
    manual: null,
    legacy: false,
  };
}

// ---------------------------------------------------------------------------
// Nueva importación / manual
// ---------------------------------------------------------------------------

/**
 * Almacenar un nuevo automático: reinicia manual y legacy; conserva note fuera.
 */
export function startNewImport(prev: T06Axes, auto: T06Axes): T06Axes {
  return {
    auto: auto.auto,
    autoKind: auto.autoKind,
    autoDetail: auto.autoDetail,
    manual: null,
    legacy: false,
  };
}

/**
 * Aplica veredicto manual.
 * - Legacy FAIL rechaza PASS.
 * - Cualquier otro manual sobre legacy lo convierte en registro nuevo (auto nulos).
 */
export function applyManual(axes: T06Axes, verdict: ManualVerdict): ApplyManualResult {
  if (verdict === null) {
    return { axes: { ...axes, manual: null }, rejected: false };
  }

  if (axes.legacy) {
    // E2: legacy fail rechaza PASS
    if (verdict === 'pass') {
      // Necesitamos el status efectivo legacy; el caller pasa ejes con status
      // vía effectiveT06. Aquí solo tenemos ejes: si auto es null y legacy,
      // el status legacy se maneja en applyManualWithStatus.
      return { axes, rejected: true };
    }
    // Otro manual sobre legacy → registro nuevo con ejes auto nulos
    return {
      axes: {
        auto: null,
        autoKind: null,
        autoDetail: null,
        manual: verdict,
        legacy: false,
      },
      rejected: false,
    };
  }

  return { axes: { ...axes, manual: verdict }, rejected: false };
}

/**
 * Variante que conoce el status legacy para rechazar PASS sobre FAIL legacy.
 */
export function applyManualWithStatus(
  axes: T06Axes,
  status: TestStatus,
  verdict: ManualVerdict,
): ApplyManualResult {
  if (verdict === null) {
    return { axes: { ...axes, manual: null }, rejected: false };
  }

  if (axes.legacy) {
    if (status === 'fail' && verdict === 'pass') {
      return { axes, rejected: true };
    }
    return {
      axes: {
        auto: null,
        autoKind: null,
        autoDetail: null,
        manual: verdict,
        legacy: false,
      },
      rejected: false,
    };
  }

  return { axes: { ...axes, manual: verdict }, rejected: false };
}

// ---------------------------------------------------------------------------
// Efectivo y detail
// ---------------------------------------------------------------------------

export function effectiveT06(axes: T06Axes): {
  status: VerdictStatus;
  conflict: boolean;
  auto: VerdictStatus | null;
  manual: ManualVerdict;
} {
  if (axes.legacy) {
    // En legacy el status efectivo lo aporta el registro restaurado; aquí
    // devolvemos not_run si no hay ejes. El caller usa el status guardado.
    return {
      status: 'not_run',
      conflict: false,
      auto: null,
      manual: axes.manual,
    };
  }

  const auto = axes.auto as VerdictStatus | null;
  const eff = effectiveVerdict(auto, axes.manual);
  return {
    status: eff.status,
    conflict: eff.conflict,
    auto: eff.auto,
    manual: eff.manual,
  };
}

/**
 * Detail exportable de T06: frase fija + sufijos manual/conflicto.
 * Sin contadores, sin rutas, sin claves internas.
 */
export function buildT06Detail(axes: T06Axes, effectiveStatus?: TestStatus): string {
  if (axes.legacy) {
    // El detail legacy lo aporta el registro; no se reconstruye aquí.
    return '';
  }

  const base = axes.autoDetail ?? '';
  const parts: string[] = [base];

  if (axes.manual === 'pass' || axes.manual === 'fail') {
    parts.push(`[veredicto manual: ${axes.manual}]`);
  }

  const eff = effectiveT06(axes);
  if (eff.conflict && axes.auto === 'fail' && axes.manual === 'pass') {
    parts.push('[conflicto: se conserva FAIL automatico]');
  }

  return parts.filter(Boolean).join(' ').trim();
}

/**
 * Línea de UI (puede incluir aviso de PASS sobre incomplete/unverified).
 * No se exporta al JSON.
 */
export function describeT06Line(axes: T06Axes, effectiveStatus: TestStatus): string {
  if (axes.legacy) {
    return `T06 legacy | status=${effectiveStatus} | sin procedencia automatica/manual`;
  }

  const autoPart = axes.auto
    ? `auto=${axes.auto} kind=${axes.autoKind ?? '?'}`
    : 'auto=(ninguno)';
  const manPart = axes.manual ? `manual=${axes.manual}` : 'manual=(ninguno)';
  const eff = effectiveT06(axes);
  const conf = eff.conflict ? ' | CONFLICTO' : '';
  let warn = '';
  if (
    axes.manual === 'pass' &&
    (axes.autoKind === 'incomplete' || axes.autoKind === 'unverified')
  ) {
    warn = ' | PASS manual sobre un resultado automatico no verificado/incompleto';
  }
  return `T06 ${autoPart} | ${manPart} | efectivo=${eff.status}${conf}${warn}`;
}

// ---------------------------------------------------------------------------
// Persistencia / restauración
// ---------------------------------------------------------------------------

export function serializeT06(
  axes: T06Axes,
  current: { id: string; status: TestStatus; detail: string; note: string },
): StoredT06 {
  return {
    id: current.id,
    status: current.status,
    detail: current.detail,
    note: current.note ?? '',
    auto: axes.auto,
    autoKind: axes.autoKind,
    autoDetail: axes.autoDetail,
    manual: axes.manual,
    legacy: axes.legacy,
  };
}

/**
 * Restaura un registro crudo de storage.
 * - 4 campos → legacy
 * - 5 nuevos válidos + legacy true → legacy
 * - 5 nuevos válidos + legacy false → recalcula status/detail
 * - parcial/inválido → discard → not_run
 */
export function restoreT06(raw: unknown): RestoreT06Result {
  const empty = emptyT06Axes();
  const discard = (warning: string): RestoreT06Result => ({
    axes: empty,
    status: 'not_run',
    detail: '',
    note: '',
    discarded: true,
    warning,
  });

  if (typeof raw !== 'object' || raw === null) {
    return discard('Registro T06 invalido: no es un objeto.');
  }

  const r = raw as Record<string, unknown>;
  const id = r.id;
  if (id !== 'T06') {
    return discard('Registro T06 invalido: id distinto de T06.');
  }

  const hasNew =
    'auto' in r || 'autoKind' in r || 'autoDetail' in r || 'manual' in r || 'legacy' in r;

  // Forma antigua de 4 campos
  if (!hasNew) {
    const status = r.status;
    const detail = r.detail;
    const note = typeof r.note === 'string' ? r.note : '';
    if (!isTestStatus(status) || typeof detail !== 'string') {
      return discard('Registro T06 legacy invalido: status/detail incorrectos.');
    }
    return {
      axes: {
        auto: null,
        autoKind: null,
        autoDetail: null,
        manual: null,
        legacy: true,
      },
      status,
      detail,
      note,
      discarded: false,
      warning: null,
    };
  }

  // Debe tener los 5 campos
  const required = ['auto', 'autoKind', 'autoDetail', 'manual', 'legacy'] as const;
  for (const k of required) {
    if (!(k in r)) {
      return discard(`Registro T06 incompleto: falta campo ${k}.`);
    }
  }

  const auto = r.auto;
  const autoKind = r.autoKind;
  const autoDetail = r.autoDetail;
  const manual = r.manual;
  const legacy = r.legacy;
  const status = r.status;
  const detail = r.detail;
  const note = typeof r.note === 'string' ? r.note : '';

  if (
    !isAutoAxis(auto) ||
    !isAutoKind(autoKind) ||
    !(autoDetail === null || typeof autoDetail === 'string') ||
    !isManual(manual) ||
    typeof legacy !== 'boolean'
  ) {
    return discard('Registro T06 con tipos de ejes invalidos.');
  }

  if (!autoTripleOk(auto, autoKind, autoDetail)) {
    return discard('Registro T06 con ejes automaticos incoherentes.');
  }

  if (legacy) {
    // Si legacy, los ejes auto/manual deben ser null
    if (auto !== null || autoKind !== null || autoDetail !== null || manual !== null) {
      return discard('Registro T06 legacy con ejes no nulos.');
    }
    if (!isTestStatus(status) || typeof detail !== 'string') {
      return discard('Registro T06 legacy invalido: status/detail.');
    }
    return {
      axes: {
        auto: null,
        autoKind: null,
        autoDetail: null,
        manual: null,
        legacy: true,
      },
      status,
      detail,
      note,
      discarded: false,
      warning: null,
    };
  }

  // Registro nuevo: recalcular status y detail desde ejes
  const axes: T06Axes = {
    auto,
    autoKind,
    autoDetail,
    manual,
    legacy: false,
  };
  const eff = effectiveT06(axes);
  const builtDetail = buildT06Detail(axes);

  return {
    axes,
    status: eff.status as TestStatus,
    detail: builtDetail,
    note,
    discarded: false,
    warning: null,
  };
}
