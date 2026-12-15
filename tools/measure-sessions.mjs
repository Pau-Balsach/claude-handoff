#!/usr/bin/env node
// Tarea 0.6 (instrumentacion): mide tamanos de sesiones locales (.jsonl) para decidir MAX_READ_BYTES y documentar ADR-0004.
// PRIVACIDAD: imprime SOLO numeros. Nunca nombres de fichero, rutas, contenido ni UUID. Solo lectura; no sigue enlaces simbolicos.
// Uso: node tools/measure-sessions.mjs <directorio>
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const MAX_READ_BYTES = 5 * 1024 * 1024;
const MAX_FILES = 20000;

export function measureDir(root) {
  const base = resolve(root);
  const sizes = [];
  let maxDepth = 0, longestPath = 0, totalLines = 0, longestLine = 0, skippedLinks = 0, unreadable = 0, truncated = false;
  const walk = (dir, depth) => {
    let names;
    try { names = readdirSync(dir); } catch { unreadable += 1; return; }
    for (const n of names) {
      if (sizes.length >= MAX_FILES) { truncated = true; return; }
      const f = join(dir, n);
      let st;
      try { st = lstatSync(f); } catch { unreadable += 1; continue; }
      if (st.isSymbolicLink()) { skippedLinks += 1; continue; }
      if (st.isDirectory()) { walk(f, depth + 1); continue; }
      if (!st.isFile() || !n.toLowerCase().endsWith('.jsonl')) continue;
      sizes.push(st.size);
      maxDepth = Math.max(maxDepth, depth + 1);
      longestPath = Math.max(longestPath, f.length);
      if (st.size <= MAX_READ_BYTES * 4) {
        try {
          for (const l of readFileSync(f, 'utf8').split('\n')) { if (l) { totalLines += 1; longestLine = Math.max(longestLine, l.length); } }
        } catch { unreadable += 1; }
      }
    }
  };
  walk(base, 0);
  sizes.sort((a, b) => a - b);
  const pct = (p) => (sizes.length ? sizes[Math.min(sizes.length - 1, Math.ceil(p * sizes.length) - 1)] : 0);
  return {
    files: sizes.length, totalBytes: sizes.reduce((a, b) => a + b, 0), max: sizes.at(-1) ?? 0, median: pct(0.5), p95: pct(0.95),
    overMaxRead: sizes.filter((s) => s > MAX_READ_BYTES).length, totalLines, longestLine, maxDepth, longestPathChars: longestPath,
    skippedLinks, unreadable, truncated,
  };
}

export function describeMeasure(m) {
  return [
    'medicion de sesiones (solo numeros; sin nombres ni rutas ni contenido)',
    `ficheros_jsonl=${m.files} bytes_total=${m.totalBytes} max=${m.max} mediana=${m.median} p95=${m.p95}`,
    `sobre_MAX_READ_BYTES(${MAX_READ_BYTES})=${m.overMaxRead}`,
    `lineas_total=${m.totalLines} linea_mas_larga_chars=${m.longestLine}`,
    `profundidad_max=${m.maxDepth} ruta_mas_larga_chars=${m.longestPathChars}`,
    `enlaces_omitidos=${m.skippedLinks} ilegibles=${m.unreadable} truncado=${m.truncated}`,
    '(las lineas solo se leen en ficheros <= 20 MiB; es una medicion, no una exportacion)',
  ].join('\n');
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) {
  const dir = process.argv[2];
  if (!dir) { console.error('Uso: node tools/measure-sessions.mjs <directorio>'); process.exit(2); }
  console.log(describeMeasure(measureDir(dir)));
}
