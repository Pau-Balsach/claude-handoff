import type { FileTimeline, FileVersion } from '@claude-handoff/file-engine';

export const ADAPTER_ID = 'version-engine';

export type Confidence = 'high' | 'medium' | 'low';
export type Status = 'determined' | 'ambiguous' | 'undetermined';

/** Senales externas por version (las aporta el analisis de la conversacion; aqui no se infieren del texto). */
export interface VersionSignals {
  /** Claude declaro explicitamente que esta version es la final/terminada. */
  claudeMarkedFinal?: boolean;
  /** El usuario la acepto o pidio conservarla. */
  userAccepted?: boolean;
  /** Una herramienta posterior la uso como entrada. */
  usedByLaterTool?: boolean;
  /** Hubo validacion posterior con exito (por si sola no hace final). */
  validatedLater?: boolean;
}

export interface RankingEvidence {
  signal: string;
  points: number;
  certainty: 'confirmed' | 'inferred';
}

export interface ScoredVersion {
  versionId: string;
  seq: number;
  score: number;
  eligibleForFinal: boolean;
  evidence: RankingEvidence[];
}

export interface VersionRanking {
  pathKey: string;
  displayPath: string;
  recommendedCurrent: string | null;
  currentStatus: Status;
  recommendedFinal: string | null;
  finalStatus: Status;
  confidence: Confidence;
  requiresReview: boolean;
  reasons: string[];
  /** Versiones a revisar por el usuario (otras candidatas o copias identicas). */
  alternatives: string[];
  scored: ScoredVersion[];
}

const POINTS = { claudeMarkedFinal: 5, userAccepted: 4, usedByLaterTool: 2, validatedLater: 2, latestComplete: 1 } as const;
const STRONG = (s: VersionSignals | undefined): boolean => s?.claudeMarkedFinal === true || s?.userAccepted === true;

function scoreVersion(v: FileVersion, signals: VersionSignals | undefined, isLatestComplete: boolean): ScoredVersion {
  const evidence: RankingEvidence[] = [];
  const add = (signal: string, points: number, certainty: RankingEvidence['certainty']): void => {
    evidence.push({ signal, points, certainty });
  };
  if (signals?.claudeMarkedFinal) add('Claude la marco como final', POINTS.claudeMarkedFinal, 'confirmed');
  if (signals?.userAccepted) add('El usuario la acepto', POINTS.userAccepted, 'confirmed');
  if (signals?.usedByLaterTool) add('Usada despues como entrada de una herramienta', POINTS.usedByLaterTool, 'inferred');
  if (signals?.validatedLater) add('Validacion posterior con exito (no concluyente por si sola)', POINTS.validatedLater, 'inferred');
  if (isLatestComplete) add('Ultima version con contenido completo', POINTS.latestComplete, 'inferred');
  return {
    versionId: v.versionId,
    seq: v.seq,
    score: evidence.reduce((a, e) => a + e.points, 0),
    eligibleForFinal: v.applied && v.state === 'complete',
    evidence,
  };
}

export function rankFileVersions(timeline: FileTimeline, signals: Record<string, VersionSignals> = {}): VersionRanking {
  const reasons: string[] = [];
  const applied = timeline.versions.filter((v) => v.applied);
  const complete = applied.filter((v) => v.state === 'complete');
  const latestApplied = applied[applied.length - 1] ?? null;
  const latestComplete = complete[complete.length - 1] ?? null;
  const scored = timeline.versions.map((v) => scoreVersion(v, signals[v.versionId], v === latestComplete));

  let recommendedCurrent: string | null = null;
  let currentStatus: Status = 'undetermined';
  const alternatives = new Set<string>();

  if (!latestApplied) {
    reasons.push('Ninguna operacion aplicada: no hay version actual.');
  } else {
    recommendedCurrent = latestApplied.versionId;
    if (latestApplied.state === 'complete') {
      currentStatus = 'determined';
    } else {
      currentStatus = 'ambiguous';
      reasons.push(`La ultima operacion aplicada tiene estado ${latestApplied.state}: su contenido no esta confirmado.`);
      if (latestComplete && latestComplete !== latestApplied) alternatives.add(latestComplete.versionId);
    }
  }

  // Final: solo con senal explicita sobre una version completa.
  let recommendedFinal: string | null = null;
  let finalStatus: Status = 'undetermined';
  const strong = scored.filter((s) => s.eligibleForFinal && STRONG(signals[s.versionId]));
  if (strong.length === 0) {
    reasons.push('Sin senal explicita de version final (Claude/usuario): NO DETERMINADO. Ser la mas reciente no basta.');
  } else {
    const best = Math.max(...strong.map((s) => s.score));
    const top = strong.filter((s) => s.score === best);
    const pick = top[top.length - 1] as ScoredVersion;
    recommendedFinal = pick.versionId;
    const pickVersion = timeline.versions.find((v) => v.versionId === pick.versionId) as FileVersion;
    const shaOf = (id: string): string | null => timeline.versions.find((v) => v.versionId === id)?.sha256 ?? null;
    const sameContent = strong.filter((s) => shaOf(s.versionId) === pickVersion.sha256);
    if (top.some((s) => shaOf(s.versionId) !== pickVersion.sha256)) {
      finalStatus = 'ambiguous';
      reasons.push('Varias versiones con contenido distinto tienen la misma puntuacion como final.');
      for (const s of top) if (s.versionId !== pick.versionId) alternatives.add(s.versionId);
    } else {
      const later = applied.filter((v) => v.seq > pickVersion.seq);
      if (later.length > 0) {
        finalStatus = 'ambiguous';
        reasons.push(`Tras la version marcada como final hubo ${later.length} operacion(es) aplicada(s) mas: puede haber cambios posteriores.`);
        if (latestApplied) alternatives.add(latestApplied.versionId);
      } else {
        finalStatus = 'determined';
      }
      for (const s of sameContent) if (s.versionId !== pick.versionId) alternatives.add(s.versionId);
    }
  }

  const hasDeletion = timeline.possibleDeletions.length > 0;
  if (hasDeletion) reasons.push('Hay posibles borrados por heuristica de shell: confirmar que el fichero sigue existiendo.');

  let confidence: Confidence = 'low';
  if (!hasDeletion) {
    if (finalStatus === 'determined' && currentStatus === 'determined') {
      const both = recommendedFinal !== null && signals[recommendedFinal]?.claudeMarkedFinal === true && signals[recommendedFinal]?.userAccepted === true;
      confidence = both ? 'high' : 'medium';
    } else if (finalStatus === 'undetermined' && currentStatus === 'determined') {
      confidence = 'medium';
    }
  }
  const requiresReview = hasDeletion || currentStatus === 'ambiguous' || finalStatus === 'ambiguous';
  alternatives.delete(recommendedCurrent ?? '');
  alternatives.delete(recommendedFinal ?? '');

  return {
    pathKey: timeline.pathKey,
    displayPath: timeline.displayPath,
    recommendedCurrent,
    currentStatus,
    recommendedFinal,
    finalStatus,
    confidence,
    requiresReview,
    reasons,
    alternatives: [...alternatives],
    scored,
  };
}

export function rankAll(timelines: FileTimeline[], signals: Record<string, VersionSignals> = {}): VersionRanking[] {
  return timelines.map((t) => rankFileVersions(t, signals));
}
