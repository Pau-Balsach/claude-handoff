/**
 * ImportLedger (R-RUTAS, tarea 3): registro de lectura POR ARCHIVO. Modulo puro: sin DOM, sin red, sin I/O.
 *
 * - Cada archivo acaba exactamente en UNO de cuatro estados y no puede cambiar de estado una vez registrado.
 * - Invariante: totalSeen = readOk + skippedSensitive + tooLarge + readError.
 * - Un archivo cuenta como `read` solo cuando su lectura se completo; inventariarlo/enumerarlo no basta.
 * - Privacidad: solo contadores y categorias de error de una lista cerrada. NUNCA rutas, nombres, contenido,
 *   identificadores de sesion ni mensajes de error. El ledger identifica cada archivo por su POSICION (entero)
 *   en la lista procesada, solo para impedir doble conteo; esos enteros no salen en el snapshot.
 * - Nunca lanza excepciones: lo invalido se rechaza y se cuenta.
 */

export const FILE_STATUSES = ['read', 'skipped_sensitive', 'too_large', 'read_error'] as const;
export type FileStatus = (typeof FILE_STATUSES)[number];

/** Lista cerrada de categorias de error permitidas. */
export const SAFE_ERROR_NAMES = ['NotFoundError', 'NotReadableError', 'SecurityError', 'AbortError', 'other'] as const;
export type SafeErrorName = (typeof SAFE_ERROR_NAMES)[number];

export type FileOutcome =
  | { status: 'read' }
  | { status: 'skipped_sensitive' }
  | { status: 'too_large' }
  | { status: 'read_error'; error?: unknown };

export type RecordResult =
  | { ok: true }
  | { ok: false; reason: 'duplicate' | 'invalid_index' | 'invalid_outcome' };

export interface LedgerSnapshot {
  totalSeen: number;
  readOk: number;
  skippedSensitive: number;
  tooLarge: number;
  readError: number;
  /** Desglose de `readError` por categoria permitida (suma = readError). */
  readErrorByName: Record<SafeErrorName, number>;
  /** Intentos rechazados (no cuentan en totalSeen). */
  rejectedDuplicates: number;
  rejectedInvalid: number;
}

/**
 * Clasifica un error en la lista permitida. Solo se lee `name`; el mensaje y cualquier otro dato se ignoran.
 * Cualquier valor que no sea exactamente un nombre permitido (o que no sea un objeto con `name`) -> `other`.
 */
export function classifyReadError(error: unknown): SafeErrorName {
  try {
    if (typeof error === 'object' && error !== null) {
      const n = (error as { name?: unknown }).name;
      if (typeof n === 'string' && (SAFE_ERROR_NAMES as readonly string[]).includes(n) && n !== 'other') return n as SafeErrorName;
    }
  } catch {
    /* getters hostiles: se trata como other */
  }
  return 'other';
}

/** Comprueba el invariante y la coherencia del desglose de errores de un snapshot. */
export function verifyLedgerInvariant(s: LedgerSnapshot): boolean {
  const byName = SAFE_ERROR_NAMES.reduce((n, k) => n + s.readErrorByName[k], 0);
  return s.totalSeen === s.readOk + s.skippedSensitive + s.tooLarge + s.readError && byName === s.readError;
}

export class ImportLedger {
  private readonly seen = new Set<number>();
  private readOk = 0;
  private skippedSensitive = 0;
  private tooLarge = 0;
  private readError = 0;
  private totalSeen = 0;
  private rejectedDuplicates = 0;
  private rejectedInvalid = 0;
  private readonly byName: Record<SafeErrorName, number> = { NotFoundError: 0, NotReadableError: 0, SecurityError: 0, AbortError: 0, other: 0 };

  /**
   * Registra el resultado FINAL de un archivo.
   * @param fileIndex posicion del archivo (entero >= 0) en la lista procesada; unica por archivo.
   * Un segundo registro del mismo indice se RECHAZA (el primero se conserva): no se cuenta dos veces ni se cambia el resultado.
   */
  record(fileIndex: number, outcome: FileOutcome): RecordResult {
    if (typeof fileIndex !== 'number' || !Number.isSafeInteger(fileIndex) || fileIndex < 0) {
      this.rejectedInvalid += 1;
      return { ok: false, reason: 'invalid_index' };
    }
    const status = typeof outcome === 'object' && outcome !== null ? (outcome as { status?: unknown }).status : undefined;
    if (typeof status !== 'string' || !(FILE_STATUSES as readonly string[]).includes(status)) {
      this.rejectedInvalid += 1;
      return { ok: false, reason: 'invalid_outcome' };
    }
    if (this.seen.has(fileIndex)) {
      this.rejectedDuplicates += 1;
      return { ok: false, reason: 'duplicate' };
    }
    this.seen.add(fileIndex);
    this.totalSeen += 1;
    switch (status as FileStatus) {
      case 'read': this.readOk += 1; break;
      case 'skipped_sensitive': this.skippedSensitive += 1; break;
      case 'too_large': this.tooLarge += 1; break;
      case 'read_error':
        this.readError += 1;
        this.byName[classifyReadError((outcome as { error?: unknown }).error)] += 1;
        break;
    }
    return { ok: true };
  }

  /** Copia inmutable con SOLO contadores. */
  snapshot(): LedgerSnapshot {
    return Object.freeze({
      totalSeen: this.totalSeen,
      readOk: this.readOk,
      skippedSensitive: this.skippedSensitive,
      tooLarge: this.tooLarge,
      readError: this.readError,
      readErrorByName: Object.freeze({ ...this.byName }),
      rejectedDuplicates: this.rejectedDuplicates,
      rejectedInvalid: this.rejectedInvalid,
    });
  }
}
