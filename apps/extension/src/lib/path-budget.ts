/**
 * Calculo PREVENTIVO de longitud de rutas (R-RUTAS, capa 1; ADR-0008). Modulo puro: sin DOM, sin red, sin I/O.
 *
 * - MAX_SAFE_PATH es un umbral PROVISIONAL de la extension. NO es un limite universal ni esta demostrado.
 * - Las longitudes se miden en unidades UTF-16 (`string.length`), como cuenta Windows.
 * - Solo se devuelven NUMEROS: nunca rutas ni nombres (regla de privacidad).
 * - Nunca lanza excepciones ni bloquea la importacion: las entradas invalidas se ignoran y se cuentan.
 *
 * Nota para quien lo integre: `webkitRelativePath` incluye como primer segmento el nombre de la carpeta
 * elegida. Si `folderLength` es la longitud de la ruta absoluta de esa carpeta (que ya incluye ese nombre),
 * pasar la ruta sin quitar ese segmento SOBREESTIMA el total. La decision se toma en la integracion (tarea 2).
 */

/** Umbral preventivo provisional (caracteres de ruta absoluta). No es un limite universal. */
export const MAX_SAFE_PATH = 240;
/** Margen estimado inferior a este valor: advertencia. */
export const WARNING_MARGIN = 100;
/** Margen estimado inferior a este valor: advertencia critica. */
export const CRITICAL_MARGIN = 20;
/** Ruta corta recomendada al usuario. */
export const RECOMMENDED_SHORT_PATH = 'C:\\ch';

/**
 * - `unknown`: no se puede calcular margen (carpeta desconocida o invalida, o sin rutas validas).
 * - `ok`: margen >= WARNING_MARGIN.
 * - `warning`: CRITICAL_MARGIN <= margen < WARNING_MARGIN.
 * - `critical`: margen < CRITICAL_MARGIN (incluye margenes negativos).
 */
export type PathRiskLevel = 'unknown' | 'ok' | 'warning' | 'critical';

export interface PathBudget {
  /** Rutas validas (cadenas) consideradas. */
  fileCount: number;
  /** Entradas ignoradas por no ser cadenas. */
  invalidEntries: number;
  /** Longitud relativa maxima (0 si no hay rutas validas). */
  maxRelativeLength: number;
  /**
   * Presupuesto estimado: longitud maxima de la ruta absoluta de la carpeta para que el margen sea >= 0,
   * es decir `MAX_SAFE_PATH - 1 - maxRelativeLength`. Puede ser negativo. Es una ESTIMACION: no implica
   * que se conozca el margen real. `null` si no hay rutas validas.
   */
  folderBudget: number | null;
  /** Indica si se recibio una longitud de carpeta y era valida (entero >= 1). */
  folderLengthKnown: boolean;
  /** Se recibio un valor de longitud de carpeta pero no era valido (se trata como desconocida). */
  folderLengthInvalid: boolean;
  /** Solo si la carpeta es conocida: `folderLength + 1 + maxRelativeLength`. Si no, `null`. */
  estimatedTotal: number | null;
  /** Solo si la carpeta es conocida: `MAX_SAFE_PATH - estimatedTotal` (puede ser negativo). Si no, `null`. */
  estimatedMargin: number | null;
  level: PathRiskLevel;
  /** Recomendar una ruta corta (`RECOMMENDED_SHORT_PATH`): true en `warning` y `critical`. */
  recommendShortPath: boolean;
  /** Decision aprobada: el calculo nunca bloquea la importacion. */
  blocksImport: false;
}

/** Longitud relativa maxima de una lista de rutas; ignora no-cadenas; 0 si no hay ninguna. */
export function maxRelativeLength(relativePaths: readonly unknown[]): number {
  let max = 0;
  for (const p of relativePaths) {
    if (typeof p === 'string' && p.length > max) max = p.length;
  }
  return max;
}

/** Clasifica un margen estimado (entero) segun los umbrales aprobados. */
export function classifyMargin(margin: number): PathRiskLevel {
  if (typeof margin !== 'number' || Number.isNaN(margin)) return 'unknown';
  if (margin < CRITICAL_MARGIN) return 'critical';
  if (margin < WARNING_MARGIN) return 'warning';
  return 'ok';
}

function isValidFolderLength(n: unknown): n is number {
  return typeof n === 'number' && Number.isSafeInteger(n) && n >= 1;
}

/**
 * Calcula presupuesto, total y margen estimados.
 * @param relativePaths rutas relativas (p. ej. `webkitRelativePath`); solo se mide su longitud.
 * @param folderLength longitud de la ruta absoluta de la carpeta, si se conoce (entero >= 1).
 */
export function assessPathBudget(relativePaths: readonly unknown[], folderLength?: unknown): PathBudget {
  let fileCount = 0;
  let max = 0;
  for (const p of relativePaths) {
    if (typeof p === 'string') {
      fileCount += 1;
      if (p.length > max) max = p.length;
    }
  }
  const invalidEntries = relativePaths.length - fileCount;
  const hasPaths = fileCount > 0;
  const folderProvided = folderLength !== undefined && folderLength !== null;
  const folderLengthKnown = isValidFolderLength(folderLength);
  const folderLengthInvalid = folderProvided && !folderLengthKnown;

  const folderBudget = hasPaths ? MAX_SAFE_PATH - 1 - max : null;
  let estimatedTotal: number | null = null;
  let estimatedMargin: number | null = null;
  let level: PathRiskLevel = 'unknown';
  if (hasPaths && folderLengthKnown) {
    estimatedTotal = folderLength + 1 + max;
    estimatedMargin = MAX_SAFE_PATH - estimatedTotal;
    level = classifyMargin(estimatedMargin);
  }
  return {
    fileCount,
    invalidEntries,
    maxRelativeLength: max,
    folderBudget,
    folderLengthKnown,
    folderLengthInvalid,
    estimatedTotal,
    estimatedMargin,
    level,
    recommendShortPath: level === 'warning' || level === 'critical',
    blocksImport: false,
  };
}
