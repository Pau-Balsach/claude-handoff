/**
 * Politica de SALIDAS PUBLICAS (TAREA 6.2). Modulo puro: sin DOM, sin red, sin almacenamiento.
 *
 * "Salida publica" = todo lo que la pagina pone donde el usuario puede copiarlo, descargarlo, capturarlo o pegarlo
 * en un informe: pantalla, informe JSON (pre / portapapeles / descarga), alert, console. Ver
 * docs/phase-0/auditoria-salidas-publicas-6.2.md (inventario S-01..S-18 y canarios).
 *
 * Dos reglas se aplican aqui:
 *  1. Un error NUNCA se publica con su mensaje ni su pila: solo su categoria, de una lista cerrada (la misma del
 *     ImportLedger). Los mensajes pueden contener fragmentos de contenido, rutas o nombres (p. ej. un SyntaxError de
 *     JSON.parse incluye un trozo del texto leido).
 *  2. El texto libre que escribe el usuario (notas) pasa por una omision APROXIMADA de rutas antes de exportarse.
 *     Es una red de seguridad, NO una garantia: el texto libre sigue siendo responsabilidad de quien lo escribe.
 */
import { classifyReadError } from './import-ledger';
import type { SafeErrorName } from './import-ledger';

/** Categoria publica de un error: SOLO un nombre de la lista cerrada. Nunca lanza. */
export function publicErrorLabel(e: unknown): SafeErrorName {
  return classifyReadError(e);
}

/** Texto fijo para avisar de un fallo sin mostrar el mensaje original. */
export function publicErrorText(e: unknown): string {
  return `Error (categoria: ${publicErrorLabel(e)}). Por privacidad no se muestra el mensaje original.`;
}

const LEGACY_STATUSES = ['not_run', 'pass', 'fail', 'info', 'n_a'] as const;

/**
 * D2 (TAREA 6.2 cierre): un registro T06 ANTIGUO restaurado de `storage` (formato previo a 4B, sin ejes) no se exporta
 * con su `detail` original, que pudo escribirse con un formato anterior sin controles de privacidad. Se sustituye por
 * una frase fija que solo lleva el estado (valor de una lista cerrada; cualquier otro valor -> not_run).
 */
export function legacyT06Detail(status: unknown): string {
  const s = (LEGACY_STATUSES as readonly unknown[]).includes(status) ? String(status) : 'not_run';
  return `Registro T06 anterior (formato previo a 4B): detalle original no exportado por privacidad; estado=${s}`;
}

/**
 * D5 (TAREA 6.3 cierre): extiende D2 a los registros T01-T05 y T07-T11 y P01 restaurados de `storage` con formato
 * previo a 6.2. Los registros que escribe esta version llevan en `storage` la marca `fmt: STORAGE_FORMAT`; uno sin
 * esa marca (o con otro valor) es "anterior" y su `detail` no se exporta: se sustituye por una frase fija con el
 * estado (lista cerrada; cualquier otro valor -> not_run). T06 sigue su propio camino (D2). Un `detail` vacio no
 * tiene nada que ocultar y se exporta vacio.
 */
export const STORAGE_FORMAT = '6.2';
export const D5_IDS: readonly string[] = ['T01', 'T02', 'T03', 'T04', 'T05', 'T07', 'T08', 'T09', 'T10', 'T11', 'P01'];

/** ¿Este registro restaurado es de formato anterior a 6.2 y le aplica D5? (T06 queda fuera: lo cubre D2). */
export function isLegacyD5Record(id: unknown, fmt: unknown): boolean {
  return typeof id === 'string' && D5_IDS.includes(id) && fmt !== STORAGE_FORMAT;
}

export function legacyD5Detail(id: string, status: unknown): string {
  const s = (LEGACY_STATUSES as readonly unknown[]).includes(status) ? String(status) : 'not_run';
  const safeId = D5_IDS.includes(id) ? id : 'desconocido';
  return `Registro ${safeId} anterior (formato previo a 6.2): detalle original no exportado por privacidad; estado=${s}`;
}

export const PATH_REDACTION = '[ruta omitida]';

// Un fragmento solo se considera ruta si empieza al principio del texto o tras un espacio/delimitador habitual.
// Asi "T06/import", "1/2", "2026/12/08" o "https://claude.ai/x" no se tocan.
const B = '(?<![^\\s"\'(\\[{<=,;])';
// Segmentos intermedios: admiten espacios (carpetas como "Mis documentos"); el ultimo termina en espacio.
const WIN_DIR = '(?:[^\\\\/:*?"<>|\\r\\n]+[\\\\/])*';
const WIN_LAST = '[^\\\\/:*?"<>|\\s]*';

const PATTERNS: RegExp[] = [
  // file:///C:/Users/x/...
  /file:\/\/[^\s"'<>]*/gi,
  // C:\Users\Nombre Apellido\x , C:/x , \\?\C:\x
  new RegExp(`${B}(?:\\\\\\\\\\?\\\\)?[A-Za-z]:[\\\\/]${WIN_DIR}${WIN_LAST}`, 'g'),
  // \\servidor\recurso\x , \\?\UNC\servidor\recurso
  new RegExp(`${B}\\\\\\\\[^\\s\\\\/]+[\\\\/]${WIN_DIR}${WIN_LAST}`, 'g'),
  // %USERPROFILE%\x , ~/x , $HOME/x
  new RegExp(`${B}(?:%[A-Za-z_][A-Za-z0-9_]*%|~|\\$HOME|\\$\\{HOME\\})[\\\\/][^\\s"'<>|]*`, 'g'),
  // /Users/Nombre Apellido/x , /home/usuario/x (el nombre de usuario puede llevar espacios)
  new RegExp(`${B}/(?:Users|home)/[^/\\r\\n"'<>|*?]+(?:/[^/\\s"'<>|*?]+)*/?`, 'g'),
  // cualquier otra ruta absoluta POSIX con al menos dos segmentos
  new RegExp(`${B}/[^/\\s"'<>|*?]+(?:/[^/\\s"'<>|*?]+)+/?`, 'g'),
];

/**
 * Sustituye por `[ruta omitida]` los fragmentos que parecen rutas absolutas (Windows, UNC, file://, ~, POSIX).
 * Deteccion APROXIMADA: puede dejar pasar rutas poco habituales y puede ocultar de mas. No muta la entrada.
 */
export function redactPathLikeText(input: string): { text: string; count: number } {
  let count = 0;
  let text = typeof input === 'string' ? input : String(input);
  for (const re of PATTERNS) {
    text = text.replace(re, () => {
      count += 1;
      return PATH_REDACTION;
    });
  }
  return { text, count };
}
