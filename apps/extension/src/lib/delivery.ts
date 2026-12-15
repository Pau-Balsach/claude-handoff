/**
 * Organizacion del ZIP exportado en DOS carpetas:
 *   1_ENTREGA_NUEVA_CUENTA/  lo unico que hay que llevar a la conversacion nueva (con LEEME_PRIMERO.txt)
 *   2_ARCHIVO_COMPLETO/      el paquete integro y verificable (hashes.sha256 valido dentro de esta carpeta)
 * Funcion pura: no toca el contenido de ningun fichero, solo decide donde va cada uno. Los originales binarios SE MUEVEN a la entrega
 * (no estaban cubiertos por hashes.sha256); el resto de la entrega son copias de ficheros de texto que tambien quedan en el archivo.
 */

export const DELIVERY_DIR = '1_ENTREGA_NUEVA_CUENTA';
export const ARCHIVE_DIR = '2_ARCHIVO_COMPLETO';

export interface DeliveryAttachment {
  name: string;
  hasText: boolean;
  hasOriginal: boolean;
}

export interface DeliveryInput {
  /** Ficheros de texto del paquete (ruta relativa -> bytes). */
  files: Record<string, Uint8Array>;
  /** Originales descargados, ya con el nombre final dentro de la carpeta (p. ej. `001-foto.png`) y su INDICE.json. */
  originals: Record<string, Uint8Array>;
  attachments: DeliveryAttachment[];
  messages: number;
}

const enc = (s: string): Uint8Array => new TextEncoder().encode(s);

/** Ultima version reconstruida de cada archivo: `files/versions/<NNN-nombre>/v<NNN>-<hash>.txt` -> `<nombre>.txt`. */
export function currentVersions(paths: string[]): { source: string; name: string }[] {
  const byDir = new Map<string, { source: string; v: number }>();
  for (const p of paths) {
    const m = /^files\/versions\/([^/]+)\/v(\d+)-[^/]*$/.exec(p);
    if (!m) continue;
    const dir = m[1]!;
    const v = Number(m[2]);
    const prev = byDir.get(dir);
    if (!prev || v > prev.v) byDir.set(dir, { source: p, v });
  }
  const used = new Map<string, number>();
  return [...byDir.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([dir, { source }]) => {
    const base = dir.replace(/^\d+-/, '') || dir;
    const n = (used.get(base) ?? 0) + 1;
    used.set(base, n);
    return { source, name: `${n > 1 ? `${dir.match(/^\d+/)?.[0] ?? n}-` : ''}${base}.txt` };
  });
}

export function buildDeliveryLayout(input: DeliveryInput): Record<string, Uint8Array> {
  const out: Record<string, Uint8Array> = {};
  const paths = Object.keys(input.files);
  for (const p of paths) out[`${ARCHIVE_DIR}/${p}`] = input.files[p]!;

  const interrupted = 'ACCION_INTERRUMPIDA.md' in input.files;
  const put = (rel: string, bytes: Uint8Array): void => void (out[`${DELIVERY_DIR}/${rel}`] = bytes);
  if (input.files['PAQUETE_UNICO.md']) put('PAQUETE_UNICO.md', input.files['PAQUETE_UNICO.md']);
  if (interrupted) put('ACCION_INTERRUMPIDA.md', input.files['ACCION_INTERRUMPIDA.md']!);
  const current = currentVersions(paths);
  for (const c of current) put(`ARCHIVOS_ACTUALES/${c.name}`, input.files[c.source]!);
  const texts = paths.filter((p) => p.startsWith('files/uploads/'));
  // Los textos pegados (sin nombre de archivo) salen como `texto-pegado-NNN.txt`.
  for (const t of texts) put(`ADJUNTOS_TEXTO/${t.slice('files/uploads/'.length).replace(/^(\d+)-sin-nombre(\.txt)?$/, 'texto-pegado-$1.txt')}`, input.files[t]!);
  const originalNames = Object.keys(input.originals).filter((n) => n !== 'INDICE.json');
  for (const [n, bytes] of Object.entries(input.originals)) put(`ADJUNTOS_ORIGINALES/${n}`, bytes);

  const missing = input.attachments.filter((a) => !a.hasText && !a.hasOriginal).map((a) => a.name);
  const lines: string[] = [
    'CLAUDE HANDOFF - ENTREGA PARA LA NUEVA CUENTA',
    '=============================================',
    '',
    `Esta carpeta es lo UNICO que necesitas llevar a la conversacion nueva (${input.messages} mensajes exportados).`,
    `Todo lo demas esta en ${ARCHIVE_DIR}/: copia integra y verificable. No hace falta subirla.`,
    '',
    'PASOS',
    '-----',
    '1. Abre un chat NUEVO en la cuenta nueva.',
    `2. Adjunta PAQUETE_UNICO.md${interrupted ? ' y ACCION_INTERRUMPIDA.md' : ''}. Con eso basta si el trabajo no depende de tus archivos (por ejemplo, vive en un servicio externo).`,
    '3. Escribe: "Lee el fichero adjunto. Primero resume el estado y lo que quedo a medias, comprueba como esta ahora lo que se estaba tocando y espera mi confirmacion antes de hacer ningun cambio."',
    '   (No le pidas "continua" a secas: la ultima accion pudo ejecutarse ya, entera o a medias, y repetirla puede duplicar el resultado. Cuando te cuente el estado, dile tu que haga.)',
    '4. Si el chat dice que no ve el contenido del adjunto: abre PAQUETE_UNICO.md, copia TODO el texto y pegalo en la caja del chat.',
    ...(current.length > 0 || texts.length > 0 || originalNames.length > 0 ? ['5. Si el trabajo depende de tus archivos (codigo, documentos, imagenes), adjunta tambien las carpetas de abajo desde el principio: puedes subir toda esta carpeta, salvo este LEEME (es para ti).', '6. Si el chat dice que no ve el contenido de algun adjunto, deja SOLO PAQUETE_UNICO.md (y ACCION_INTERRUMPIDA.md si existe) y pega su texto en la caja.'] : []),
    '',
    'QUE HAY EN ESTA CARPETA Y PARA QUE',
    '----------------------------------',
    '- PAQUETE_UNICO.md: SIEMPRE. Prompt de continuacion + estado del trabajo + historial compacto + ultima version de cada archivo. Es el adjunto principal.',
  ];
  if (interrupted) lines.push('- ACCION_INTERRUMPIDA.md: la conversacion se corto a mitad de una accion. Trae las peticiones COMPLETAS (comandos/codigo) y sus resultados, para ver que se estaba creando o modificando y reanudarlo. Tambien esta dentro de PAQUETE_UNICO.md (seccion E), pero aqui se lee entero y sin recortes.');
  if (current.length > 0) lines.push(`- ARCHIVOS_ACTUALES/ (${current.length}): la ULTIMA version reconstruida de cada archivo que Claude creo o modifico, completa y sin recortar. Llevan .txt al final por seguridad (para que no se ejecuten por error): quitalo para usarlos. No se asume que sean las versiones definitivas.`);
  if (texts.length > 0) lines.push(`- ADJUNTOS_TEXTO/ (${texts.length}): el texto de los archivos que SUBISTE a la conversacion (los extrajo Claude). Sin ellos, el chat nuevo no ve tus archivos de partida.`);
  if (originalNames.length > 0) lines.push(`- ADJUNTOS_ORIGINALES/ (${originalNames.length}): los archivos originales (imagenes, etc.) que se pudieron descargar. Subelos al chat nuevo si hacen falta; no se escanean en busca de secretos.`);
  lines.push('');
  if (missing.length > 0) {
    lines.push('LO QUE NO SE PUDO RECUPERAR (subelo a mano al chat nuevo si hace falta)', '-----------------------------------------------------------------', ...missing.map((n) => `- ${n}`), '', 'Claude no dio ni el texto ni una descarga del original de estos adjuntos.', '');
  }
  lines.push('ANTES DE COMPARTIR', '------------------', 'El paquete enmascara claves y contrasenas de forma aproximada (no garantiza encontrarlas todas). Revisa los ficheros antes de subirlos o compartirlos.', '');
  out[`${DELIVERY_DIR}/LEEME_PRIMERO.txt`] = enc(lines.join('\n'));

  out[`${ARCHIVE_DIR}/QUE_ES_CADA_FICHERO.md`] = enc([
    '# Que es cada fichero de 2_ARCHIVO_COMPLETO',
    '',
    'Copia integra del paquete. Para comprobar que no se ha alterado: abre una terminal DENTRO de esta carpeta y ejecuta `sha256sum -c hashes.sha256`.',
    '',
    '| Fichero | Que es | Se lleva a la cuenta nueva |',
    '|---|---|---|',
    '| `CONTINUAR.md` | Estado del trabajo, mensajes clave, adjuntos y comandos recientes | No: ya va dentro de `PAQUETE_UNICO.md` |',
    '| `PROMPT_CONTINUACION.txt` | Prompt para pegar en el chat nuevo | No: ya va dentro de `PAQUETE_UNICO.md` (seccion A) |',
    '| `PAQUETE_UNICO.md` | Todo lo imprescindible en un solo fichero | Si: esta copiado en `' + DELIVERY_DIR + '/` |',
    '| `ACCION_INTERRUMPIDA.md` | Ultima accion cortada (solo si se detecto) | Si: copiado en `' + DELIVERY_DIR + '/` |',
    '| `HISTORIAL_COMPLETO.md` / `.txt` | Conversacion entera con herramientas y resultados | No: es muy grande; solo para consultar |',
    '| `conversation/messages.jsonl` | Mensajes normalizados | No: consulta/verificacion |',
    '| `conversation/tool-events.jsonl` | Todas las herramientas y resultados | No: consulta/verificacion |',
    '| `conversation/branches.json` | Ramas y mensajes alternativos | No |',
    '| `conversation/source-original.json` | Datos originales tal como los dio claude.ai | No: copia de seguridad |',
    '| `files/versions/` | TODAS las versiones de cada archivo reconstruido | No: solo la ultima va en `ARCHIVOS_ACTUALES/` |',
    '| `files/uploads/` | Texto de los adjuntos subidos | Si: copiado en `ADJUNTOS_TEXTO/` |',
    '| `files/INDICE_ARCHIVOS.json` | Indice de versiones con hashes y origen | No |',
    '| `export-manifest.json` | Recuentos, avisos y lo no recuperado | No |',
    '| `hashes.sha256` | Sumas para verificar la integridad | No |',
    '',
    `Los originales descargados (imagenes, etc.) NO estan aqui: se movieron a \`${DELIVERY_DIR}/ADJUNTOS_ORIGINALES/\`.`,
    '',
  ].join('\n'));
  return out;
}
