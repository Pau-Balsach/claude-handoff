/**
 * Exportacion de un PROYECTO de claude.ai (solo lectura, local). Recibe las respuestas JSON que leyo el script de contenido y
 * genera un ZIP con: los JSON originales (sin perder campos), PROYECTO.md legible (mejor esfuerzo sobre nombres de campo
 * observados) y ESTRUCTURA.txt (solo NOMBRES de campos y tipos, para poder ajustar el lector sin ver contenido).
 * Sin red, sin storage. Con `redact` se enmascaran secretos en la copia exportada.
 */
import { unzipSync, zipSync } from 'fflate';
import { redactText } from '@claude-handoff/secrets';
import type { ProjectFetch, ProjectPart } from './probe/probe-run';
import { ARCHIVE_DIR, DELIVERY_DIR } from './delivery';

const enc = (s: string): Uint8Array => new TextEncoder().encode(s);
const SAFE_NAME = /^[a-z][a-z0-9_]{0,39}$/;
const isRec = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v : null);

/** Lista de elementos: un array directo o la primera propiedad array de un objeto envoltorio. */
export function listOf(json: unknown): unknown[] {
  if (Array.isArray(json)) return json;
  if (isRec(json)) {
    for (const k of ['data', 'items', 'conversations', 'docs', 'files', 'results']) if (Array.isArray(json[k])) return json[k] as unknown[];
    for (const v of Object.values(json)) if (Array.isArray(v)) return v;
  }
  return [];
}

function keyTypes(o: unknown): string[] {
  if (!isRec(o)) return [];
  return Object.entries(o)
    .filter(([k]) => SAFE_NAME.test(k))
    .slice(0, 60)
    .map(([k, v]) => `${k}:${Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v}`);
}

function describePart(label: string, p: ProjectPart): string[] {
  if (!p.ok) return [`${label}: ERROR ${p.category}${p.status !== null ? ` (HTTP ${p.status})` : ''}`];
  const list = listOf(p.json);
  const out = [`${label}: OK | forma=${Array.isArray(p.json) ? 'array' : isRec(p.json) ? 'objeto' : typeof p.json} | elementos=${list.length}`];
  out.push(`  claves de nivel superior: ${keyTypes(p.json).join(', ') || '(ninguna)'}`);
  if (list.length > 0) out.push(`  claves del primer elemento: ${keyTypes(list[0]).join(', ') || '(ninguna)'}`);
  return out;
}

export function describeProjectStructure(parts: ProjectFetch): string {
  return [
    'ESTRUCTURA DEL PROYECTO (solo nombres de campos y tipos; sin contenido)',
    '',
    ...describePart('detalle', parts.details),
    ...describePart('docs (completo)', parts.docs),
    ...describePart('docs (compacto)', parts.docsCompact),
    ...describePart('ficheros', parts.files),
    ...describePart('chats (conversations_v2)', parts.conversations),
    '',
  ].join('\n');
}

function quote(t: string): string {
  return t.split('\n').map((l) => `> ${l}`).join('\n');
}

/** PROYECTO.md: mejor esfuerzo; lo que no se reconozca queda en los JSON originales. */
export function renderProjectMarkdown(parts: ProjectFetch): string {
  const out: string[] = ['# Proyecto de claude.ai (exportado)', ''];
  const d = parts.details.ok && isRec(parts.details.json) ? parts.details.json : null;
  const name = d ? str(d['name']) : null;
  if (name) out.push(`**Nombre:** ${name}`, '');
  const desc = d ? str(d['description']) : null;
  if (desc) out.push(`**Descripcion:** ${desc}`, '');
  const instr = d ? (str(d['prompt_template']) ?? str(d['instructions']) ?? str(d['custom_instructions'])) : null;
  out.push('## Instrucciones del proyecto', '', instr ? quote(instr) : '> (no se reconocio un campo de instrucciones: mira `proyecto.json`)', '');

  const full = parts.docs.ok ? listOf(parts.docs.json) : [];
  const compact = parts.docsCompact.ok ? listOf(parts.docsCompact.json) : [];
  const docs = full.length >= compact.length ? full : compact;
  out.push(`## Archivos de conocimiento (${docs.length})`, '');
  docs.forEach((doc, i) => {
    const r = isRec(doc) ? doc : {};
    const fname = str(r['file_name']) ?? str(r['name']) ?? str(r['title']) ?? `documento-${i + 1}`;
    const content = str(r['content']) ?? str(r['extracted_content']);
    out.push(`### ${fname}`, '', content ? ['~~~~~~', content.replace(/~{6,}/g, '~~~~~'), '~~~~~~'].join('\n') : '(sin texto en esta respuesta: ver `docs.json` / `ficheros.json`)', '');
  });

  const files = parts.files.ok ? listOf(parts.files.json) : [];
  if (files.length > 0) {
    out.push(`## Ficheros del proyecto (${files.length})`, '');
    for (const f of files) {
      const r = isRec(f) ? f : {};
      out.push(`- ${str(r['file_name']) ?? str(r['name']) ?? '(sin nombre)'}${typeof r['size_bytes'] === 'number' ? ` (${r['size_bytes']} bytes)` : ''}`);
    }
    out.push('');
  }

  const chats = parts.conversations.ok ? listOf(parts.conversations.json) : [];
  out.push(`## Chats del proyecto (${chats.length})`, '', 'Para exportar cada chat, abrelo en claude.ai y usa "Exportar chat abierto de claude.ai".', '');
  for (const c of chats) {
    const r = isRec(c) ? c : {};
    const id = str(r['uuid']);
    out.push(`- ${str(r['name']) ?? '(sin titulo)'}${str(r['updated_at']) ? ` — ${str(r['updated_at'])}` : ''}${id ? ` — https://claude.ai/chat/${id}` : ''}`);
  }
  out.push('');
  const failed = (['details', 'docs', 'docsCompact', 'files', 'conversations'] as const).filter((k) => !parts[k].ok);
  if (failed.length > 0) out.push('## No recuperado', '', `Partes que fallaron: ${failed.join(', ')} (ver ESTRUCTURA.txt).`, '');
  return out.join('\n');
}

export interface ProjectExport {
  zip: Uint8Array;
  zipName: string;
  summary: string;
}

export function buildProjectExport(parts: ProjectFetch, options: { redact?: boolean } = {}): ProjectExport {
  const redact = options.redact !== false;
  let redactions = 0;
  const red = (t: string): string => {
    if (!redact) return t;
    const r = redactText(t);
    redactions += r.total;
    return r.text;
  };
  const ROOT = 'claude-handoff-proyecto';
  const json = (p: ProjectPart): string => red(JSON.stringify(p.ok ? p.json : { error: p.category, status: p.status }, null, 2));
  const input: Record<string, Uint8Array> = {
    [`${ROOT}/PROYECTO.md`]: enc(red(renderProjectMarkdown(parts))),
    [`${ROOT}/ESTRUCTURA.txt`]: enc(describeProjectStructure(parts)),
    [`${ROOT}/proyecto.json`]: enc(json(parts.details)),
    [`${ROOT}/docs.json`]: enc(json(parts.docs)),
    [`${ROOT}/docs-compactos.json`]: enc(json(parts.docsCompact)),
    [`${ROOT}/ficheros.json`]: enc(json(parts.files)),
    [`${ROOT}/chats.json`]: enc(json(parts.conversations)),
  };
  const zip = zipSync(input);
  const okCount = (['details', 'docs', 'docsCompact', 'files', 'conversations'] as const).filter((k) => parts[k].ok).length;
  const docsN = parts.docs.ok ? listOf(parts.docs.json).length : 0;
  const chatsN = parts.conversations.ok ? listOf(parts.conversations.json).length : 0;
  return {
    zip,
    zipName: `${ROOT}.zip`,
    summary: `Proyecto exportado: ${okCount} de 5 partes leidas | documentos=${docsN} | chats=${chatsN} | secretos enmascarados=${redact ? redactions : 'redaccion desactivada'} | ${zip.length} bytes`,
  };
}

// ---------------- Chats del proyecto (cada uno con el mismo paquete que "Exportar chat abierto") ----------------

export interface SerializedOriginal {
  fileName: string | null;
  ok: boolean;
  b64?: string;
  category?: string;
}
export interface SerializedProjectChat {
  uuid: string;
  name: string | null;
  detail: ProjectPart;
  originals: SerializedOriginal[];
}

const safeSlug = (s: string | null, fallback: string): string => {
  const slug = (s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 50);
  return slug === '' ? fallback : slug;
};

function decodeOriginals(list: SerializedOriginal[]): { originals: { fileName: string | null; bytes: Uint8Array }[]; failed: Record<string, number> } {
  const originals: { fileName: string | null; bytes: Uint8Array }[] = [];
  const failed: Record<string, number> = {};
  for (const o of list) {
    if (o.ok && typeof o.b64 === 'string') {
      const bin = atob(o.b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      originals.push({ fileName: o.fileName, bytes });
    } else {
      const c = o.category ?? 'network_error';
      failed[c] = (failed[c] ?? 0) + 1;
    }
  }
  return { originals, failed };
}

/** Proyecto completo: lo de `buildProjectExport` + una carpeta `chats/NN-titulo/` por chat con el paquete habitual del chat. */
export async function buildFullProjectExport(
  parts: ProjectFetch & { chats?: SerializedProjectChat[] },
  buildChat: (detail: unknown, opts: { originals: { fileName: string | null; bytes: Uint8Array }[]; originalsFailed: Record<string, number> }) => Promise<{ zip: Uint8Array }>,
  options: { redact?: boolean } = {},
): Promise<ProjectExport> {
  const base = buildProjectExport(parts as ProjectFetch, options);
  const ROOT = 'claude-handoff-proyecto';
  const baseFiles = unzipSync(base.zip);
  const all: Record<string, Uint8Array> = {};
  // Material del proyecto: PROYECTO.md va a la entrega; el resto (JSON originales, estructura) al archivo.
  for (const [path, bytes] of Object.entries(baseFiles)) {
    const rel = path.split('/').slice(1).join('/');
    if (rel === 'PROYECTO.md') all[`${ROOT}/${DELIVERY_DIR}/PROYECTO.md`] = bytes;
    else all[`${ROOT}/${ARCHIVE_DIR}/${rel}`] = bytes;
  }
  const CHATS = `${ROOT}/${ARCHIVE_DIR}/chats`;
  const lines: string[] = [];
  let ok = 0;
  const chats = parts.chats ?? [];
  // Fecha de ultima actualizacion de cada chat (de la lista del proyecto) para señalar cual es el mas reciente.
  const updated = new Map<string, string>();
  for (const item of parts.conversations.ok ? listOf(parts.conversations.json) : []) {
    const r = isRec(item) ? item : {};
    const id = str(r['uuid']);
    const when = str(r['updated_at']);
    if (id && when && !Number.isNaN(Date.parse(when))) updated.set(id, when);
  }
  const newest = [...updated.entries()].sort((a, b) => Date.parse(b[1]) - Date.parse(a[1]))[0]?.[0];
  const stamp = (id: string): string => (updated.has(id) ? ` — actualizado ${updated.get(id)}${id === newest ? ' — **MAS RECIENTE**' : ''}` : '');
  const folders = new Map<string, { folder: string; name: string | null }>();
  for (let i = 0; i < chats.length; i++) {
    const c = chats[i]!;
    const folder = `${String(i + 1).padStart(2, '0')}-${safeSlug(c.name, `chat-${i + 1}`)}`;
    if (!c.detail.ok) {
      lines.push(`- ${c.name ?? '(sin titulo)'}: NO RECUPERADO (${c.detail.category})${stamp(c.uuid)}`);
      continue;
    }
    try {
      const { originals, failed } = decodeOriginals(c.originals);
      const out = await buildChat(c.detail.json, { originals, originalsFailed: failed });
      for (const [path, bytes] of Object.entries(unzipSync(out.zip))) {
        const rel = path.split('/').slice(1).join('/');
        if (rel !== '') all[`${CHATS}/${folder}/${rel}`] = bytes;
      }
      folders.set(c.uuid, { folder, name: c.name });
      lines.push(`- ${c.name ?? '(sin titulo)'}: exportado en \`chats/${folder}/\` (su entrega esta en \`${DELIVERY_DIR}/\`)${stamp(c.uuid)}`);
      ok += 1;
    } catch {
      lines.push(`- ${c.name ?? '(sin titulo)'}: NO RECUPERADO (nada_que_exportar)`);
    }
  }
  const index = [
    '# Chats exportados del proyecto', '',
    'Para continuar el trabajo, parte del chat marcado como MAS RECIENTE (describe el estado mas actual); los anteriores son contexto historico.', '',
    ...(lines.length > 0 ? lines : ['(no se leyo ningun chat)']),
    ...(parts.moreChats ? ['', 'AVISO: el proyecto declara mas chats de los leidos (solo se leyo la primera pagina de hasta 100; se exportan como maximo 25).'] : []),
    '',
  ].join('\n');
  all[`${CHATS}/INDICE_CHATS.md`] = enc(index);

  // Entrega del proyecto: PROYECTO.md + la entrega del chat mas reciente.
  const pick = (newest ? folders.get(newest) : undefined) ?? [...folders.values()][0];
  let latestFiles = 0;
  if (pick) {
    const prefix = `${CHATS}/${pick.folder}/${DELIVERY_DIR}/`;
    for (const [path, bytes] of Object.entries(all)) {
      if (!path.startsWith(prefix)) continue;
      const rel = path.slice(prefix.length);
      all[`${ROOT}/${DELIVERY_DIR}/CHAT_MAS_RECIENTE/${rel === 'LEEME_PRIMERO.txt' ? 'LEEME_DEL_CHAT.txt' : rel}`] = bytes;
      latestFiles += 1;
    }
  }
  const hasAction = Object.keys(all).some((k) => k.startsWith(`${ROOT}/${DELIVERY_DIR}/CHAT_MAS_RECIENTE/`) && k.endsWith('/ACCION_INTERRUMPIDA.md'));
  const readme = [
    'CLAUDE HANDOFF - ENTREGA DEL PROYECTO PARA LA NUEVA CUENTA',
    '==========================================================',
    '',
    `Esta carpeta es lo UNICO que necesitas llevar a la cuenta nueva. Todo lo demas esta en ${ARCHIVE_DIR}/ (copia integra, no hace falta subirla).`,
    '',
    'PASOS',
    '-----',
    '1. En la cuenta nueva, crea un proyecto nuevo.',
    '2. Abre PROYECTO.md: copia la seccion "Instrucciones del proyecto" en las instrucciones del proyecto nuevo y sube como conocimiento los archivos de conocimiento que aparecen en el mismo fichero.',
    pick
      ? `3. Abre un chat NUEVO dentro del proyecto y adjunta CHAT_MAS_RECIENTE/PAQUETE_UNICO.md${hasAction ? ' y CHAT_MAS_RECIENTE/ACCION_INTERRUMPIDA.md (la ultima accion quedo cortada)' : ''}.`
      : '3. No se pudo exportar ningun chat del proyecto: abre cada chat en claude.ai y exportalo con "Extraer chat".',
    '4. Escribe: "Lee el fichero adjunto. Primero resume el estado y lo que quedo a medias, comprueba como esta ahora lo que se estaba tocando y espera mi confirmacion antes de hacer ningun cambio."',
    '   (No le pidas "continua" a secas: la ultima accion pudo ejecutarse ya y repetirla puede duplicar el resultado. Cuando te cuente el estado, dile tu que haga.)',
    '5. Si el chat dice que no ve el contenido del adjunto, copia todo el texto del fichero y pegalo en la caja del chat.',
    '',
    'QUE HAY EN ESTA CARPETA',
    '-----------------------',
    '- PROYECTO.md: instrucciones del proyecto, archivos de conocimiento (con su texto) y lista de chats.',
    ...(pick ? [`- CHAT_MAS_RECIENTE/ (${latestFiles} ficheros): la entrega del chat mas reciente${pick.name ? ` ("${pick.name}")` : ''}. Su LEEME_DEL_CHAT.txt explica cada fichero.`] : []),
    '',
    `OTROS CHATS DEL PROYECTO (${ok} de ${chats.length} exportados)`,
    '---------------------------------------',
    `Cada uno tiene su propia entrega en ${ARCHIVE_DIR}/chats/<numero-titulo>/${DELIVERY_DIR}/. Usala solo si necesitas continuar ese chat en concreto. El indice esta en ${ARCHIVE_DIR}/chats/INDICE_CHATS.md.`,
    ...(parts.moreChats ? ['', 'AVISO: el proyecto tiene mas chats de los exportados (maximo 25 de la primera pagina).'] : []),
    '',
    'ANTES DE COMPARTIR',
    '------------------',
    'El paquete enmascara claves y contrasenas de forma aproximada (no garantiza encontrarlas todas). Revisa los ficheros antes de subirlos o compartirlos.',
    '',
  ].join('\n');
  all[`${ROOT}/${DELIVERY_DIR}/LEEME_PRIMERO.txt`] = enc(readme);
  const zip = zipSync(all);
  return { zip, zipName: base.zipName, summary: `${base.summary} | chats exportados=${ok} de ${chats.length}${parts.moreChats ? ' (hay mas chats sin leer)' : ''} | total ${zip.length} bytes` };
}
