/**
 * Integracion del calculo preventivo de rutas (R-RUTAS, capa 1) con la seleccion de carpeta.
 * Modulo puro (sin DOM ni red). Reutiliza `path-budget.ts`: aqui NO se duplican sus formulas.
 *
 * Contexto: `webkitRelativePath` incluye como PRIMER segmento el nombre de la carpeta elegida
 * (observado en Chromium 158 / Linux; Chrome y Firefox en Windows: PENDIENTE de observar, ver
 * docs/phase-0/R-RUTAS-PROGRESS.md). La longitud absoluta de la carpeta ya incluye ese nombre, asi que
 * se QUITA el primer segmento antes de calcular: totalEstimado = longitudCarpeta + 1 + longitudRelativaMaxima.
 *
 * Privacidad: el resultado solo contiene numeros, estados y niveles. Nunca rutas ni nombres.
 * Nunca lanza excepciones ni bloquea la importacion.
 */
import { MAX_SAFE_PATH, RECOMMENDED_SHORT_PATH, assessPathBudget } from './path-budget';
import type { PathBudget } from './path-budget';

/**
 * - `single_root`: todos los ficheros comparten el mismo primer segmento (se trata como carpeta raiz y se quita).
 * - `no_root`: ningun fichero tiene separador (no vienen de un selector de carpeta); no se quita nada.
 * - `inconsistent`: mezcla de ficheros con/sin separador o con primeros segmentos distintos; no se quita nada.
 * - `empty`: no hay rutas validas.
 */
export type RootStatus = 'single_root' | 'no_root' | 'inconsistent' | 'empty';
export type SeparatorKind = 'slash' | 'backslash' | 'mixed' | 'none';
/**
 * Estado de la ruta absoluta de la carpeta indicada por el usuario:
 * - `not_provided`: vacia o no indicada.
 * - `not_absolute`: no parece una ruta absoluta de Windows (`C:\...` o `\\servidor\recurso`).
 * - `root_unusable`: no hay una carpeta raiz unica en la seleccion contra la que verificarla.
 * - `root_mismatch`: el ultimo segmento de la ruta no coincide con la carpeta seleccionada.
 * - `ok`: valida y coherente con la seleccion.
 */
export type FolderStatus = 'not_provided' | 'not_absolute' | 'root_unusable' | 'root_mismatch' | 'ok';

export interface RootInfo {
  status: RootStatus;
  /** Longitud del nombre de la carpeta raiz (solo si `single_root`). */
  rootNameLength: number | null;
  separator: SeparatorKind;
}

export interface SelectionPathAnalysis {
  budget: PathBudget;
  root: RootInfo;
  folder: { status: FolderStatus; length: number | null };
  /** Datos NUMERICOS de la comparacion (para diagnosticar discrepancias sin mostrar nombres). */
  folderCheck: { rootNameLength: number | null; lastSegmentLength: number | null; removedInvisible: number };
  /** Rutas ignoradas por ser vacias o no ser cadenas. */
  invalidEntries: number;
  blocksImport: false;
}

const SEP = /[\\/]/;

function firstSep(p: string): number {
  const m = SEP.exec(p);
  return m ? m.index : -1;
}

/** Separa el segmento raiz de las rutas. No modifica la entrada. */
export function stripRootSegment(paths: readonly unknown[]): { relative: string[]; root: RootInfo; invalidEntries: number } {
  const valid: string[] = [];
  for (const p of paths) if (typeof p === 'string' && p.length > 0) valid.push(p);
  const invalidEntries = paths.length - valid.length;

  let slash = false;
  let back = false;
  for (const p of valid) {
    if (p.includes('/')) slash = true;
    if (p.includes('\\')) back = true;
  }
  const separator: SeparatorKind = slash && back ? 'mixed' : slash ? 'slash' : back ? 'backslash' : 'none';

  if (valid.length === 0) return { relative: [], root: { status: 'empty', rootNameLength: null, separator }, invalidEntries };

  const idxs = valid.map(firstSep);
  if (idxs.every((i) => i < 0)) return { relative: valid, root: { status: 'no_root', rootNameLength: null, separator }, invalidEntries };

  const rootOf = (p: string, i: number) => p.slice(0, i);
  const first = rootOf(valid[0]!, idxs[0]!);
  const consistent = idxs.every((i, k) => i > 0 && rootOf(valid[k]!, i) === first);
  if (!consistent) return { relative: valid, root: { status: 'inconsistent', rootNameLength: null, separator }, invalidEntries };

  return {
    relative: valid.map((p, k) => p.slice(idxs[k]! + 1)),
    root: { status: 'single_root', rootNameLength: first.length, separator },
    invalidEntries,
  };
}

/**
 * Caracteres invisibles que pueden colarse al copiar/pegar una ruta (controles, guion blando, espacios de ancho
 * cero, marcas bidireccionales, BOM). No forman parte de ninguna ruta real; se eliminan antes de medir y comparar.
 */
const INVISIBLE = /[\u0000-\u001F\u007F\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/g;

/** Interpreta la ruta absoluta pegada por el usuario y devuelve SOLO su longitud y el nombre de su ultimo segmento (uso interno). */
function parseFolderPath(input: unknown): { status: 'not_provided' | 'not_absolute' | 'ok'; length: number; last: string; removed: number } {
  const none = { length: 0, last: '', removed: 0 };
  if (typeof input !== 'string') return { status: 'not_provided', ...none };
  const raw = input.normalize('NFC');
  let s = raw.replace(INVISIBLE, '');
  const removed = raw.length - s.length;
  s = s.trim();
  if (s.length === 0) return { status: 'not_provided', ...none, removed };
  // "Copiar como ruta de acceso" del Explorador anade comillas.
  if (s.length >= 2 && s.startsWith('"') && s.endsWith('"')) s = s.slice(1, -1).trim();
  // Prefijo de ruta larga: no forma parte de la ruta que cuenta la extension.
  if (/^\\\\\?\\UNC\\/i.test(s)) s = '\\\\' + s.slice(8);
  else if (s.startsWith('\\\\?\\')) s = s.slice(4);
  const drive = /^[A-Za-z]:[\\/]/.test(s);
  const unc = /^\\\\[^\\/?]+[\\/][^\\/]+/.test(s);
  if (!drive && !unc) return { status: 'not_absolute', ...none, removed };
  s = s.replace(/[\\/]+$/, '');
  const i = Math.max(s.lastIndexOf('\\'), s.lastIndexOf('/'));
  return { status: 'ok', length: s.length, last: s.slice(i + 1), removed };
}

/**
 * Valida la ruta absoluta de la carpeta contra la carpeta raiz de la seleccion.
 * Solo se usa su longitud si el ultimo segmento coincide (sin distinguir mayusculas, como Windows),
 * lo que evita contar dos veces el nombre de la raiz o usar la ruta de otra carpeta.
 */
export function resolveFolderLength(input: unknown, root: RootInfo, rootName: string | null): { status: FolderStatus; length: number | null } {
  const d = resolveFolderDetail(input, root, rootName);
  return { status: d.status, length: d.length };
}

/** Igual que `resolveFolderLength`, con datos numericos de la comparacion para diagnosticar. Ambos nombres se normalizan a NFC. */
export function resolveFolderDetail(
  input: unknown,
  root: RootInfo,
  rootName: string | null,
): { status: FolderStatus; length: number | null; rootNameLength: number | null; lastSegmentLength: number | null; removedInvisible: number } {
  const p = parseFolderPath(input);
  const rn = rootName === null ? null : rootName.normalize('NFC');
  const base = { rootNameLength: rn === null ? null : rn.length, lastSegmentLength: p.status === 'ok' ? p.last.length : null, removedInvisible: p.removed };
  if (p.status !== 'ok') return { status: p.status, length: null, ...base };
  if (root.status !== 'single_root' || rn === null) return { status: 'root_unusable', length: null, ...base };
  if (p.last.toLowerCase() !== rn.toLowerCase()) return { status: 'root_mismatch', length: null, ...base };
  return { status: 'ok', length: p.length, ...base };
}

/**
 * Analiza la seleccion de carpeta (valores de `webkitRelativePath`).
 * @param folderPath ruta absoluta de la carpeta (opcional; la pega el usuario). Solo se conserva su longitud.
 */
export function analyzeSelection(webkitPaths: readonly unknown[], folderPath?: unknown): SelectionPathAnalysis {
  const { relative, root, invalidEntries } = stripRootSegment(webkitPaths);
  let rootName: string | null = null;
  if (root.status === 'single_root') {
    const f = webkitPaths.find((p): p is string => typeof p === 'string' && p.length > 0)!;
    rootName = f.slice(0, firstSep(f));
  }
  const d = resolveFolderDetail(folderPath, root, rootName);
  const folder = { status: d.status, length: d.length };
  const budget = assessPathBudget(relative, folder.length ?? undefined);
  const folderCheck = { rootNameLength: d.rootNameLength, lastSegmentLength: d.lastSegmentLength, removedInvisible: d.removedInvisible };
  return { budget, root, folder, folderCheck, invalidEntries, blocksImport: false };
}

const LEVEL_TEXT = { unknown: 'desconocido', ok: 'correcto', warning: 'advertencia', critical: 'critico' } as const;

/** Mensajes sencillos para la interfaz. Sin rutas ni nombres de ficheros. */
export function describeAnalysis(a: SelectionPathAnalysis): string[] {
  const b = a.budget;
  const out: string[] = [];
  if (b.fileCount === 0) {
    out.push('Rutas: no hay rutas validas que medir. La importacion NO se bloquea.');
    return out;
  }
  out.push(`Longitud relativa maxima detectada: ${b.maxRelativeLength} caracteres${a.root.status === 'single_root' ? ' (sin contar el nombre de la carpeta seleccionada)' : ''}.`);
  if (a.root.status === 'inconsistent') out.push('Aviso: las rutas no comparten una unica carpeta raiz; no se puede usar la longitud de la carpeta.');
  if (a.root.status === 'no_root') out.push('Aviso: las rutas no incluyen carpeta raiz (la seleccion no parece venir de un selector de carpeta).');
  if (b.folderBudget !== null) {
    out.push(
      b.folderBudget >= 0
        ? `Presupuesto estimado: la ruta absoluta de la carpeta podria tener hasta ${b.folderBudget} caracteres (umbral provisional ${MAX_SAFE_PATH}, no demostrado como limite).`
        : `Presupuesto estimado: ya se superan ${-b.folderBudget} caracteres del umbral provisional ${MAX_SAFE_PATH} solo con las rutas internas.`,
    );
  }
  if (b.estimatedMargin !== null && b.estimatedTotal !== null) {
    out.push(`Longitud de la carpeta indicada: ${a.folder.length}. Total estimado: ${b.estimatedTotal}. Margen estimado: ${b.estimatedMargin}.`);
  } else {
    out.push('Margen absoluto NO verificado: no se conoce la longitud de la ruta de la carpeta.');
    if (a.folder.status === 'not_absolute') out.push('La ruta indicada no parece una ruta absoluta de Windows (ejemplo C:\\Usuarios\\...); se ignora.');
    const fc = a.folderCheck;
    if (a.folder.status === 'root_mismatch') {
      out.push(`No verificado: el ultimo segmento de la ruta indicada no coincide con la carpeta seleccionada (${fc.lastSegmentLength} frente a ${fc.rootNameLength} caracteres); se ignora la ruta indicada. Comprueba que es la misma carpeta.`);
    }
    if (a.folder.status === 'root_unusable') out.push('No verificado: no se pudo determinar de forma fiable la carpeta raiz seleccionada, asi que no se puede comprobar la ruta indicada; se ignora.');
  }
  if (a.folderCheck.removedInvisible > 0) out.push(`Aviso: se ignoraron ${a.folderCheck.removedInvisible} caracteres invisibles de la ruta indicada antes de medirla.`);
  out.push(`Nivel: ${LEVEL_TEXT[b.level]}.`);
  if (b.recommendShortPath) {
    out.push(`Recomendacion: copia o mueve la carpeta a una ubicacion mas corta, por ejemplo ${RECOMMENDED_SHORT_PATH}. Es una recomendacion practica: no garantiza que el navegador lea todos los archivos.`);
  }
  out.push('Esto es una estimacion preventiva. No bloquea la importacion y no demuestra que se vayan a leer (o no) todos los archivos.');
  return out;
}
