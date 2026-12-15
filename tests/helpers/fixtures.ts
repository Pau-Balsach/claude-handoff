import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
export const FIXTURES = join(here, '..', '..', 'fixtures', 'synthetic');

export function readFixture(rel: string): string {
  return readFileSync(join(FIXTURES, rel), 'utf8');
}

export function readJsonFixture(rel: string): unknown {
  return JSON.parse(readFixture(rel));
}

export interface LoadedFile {
  path: string;
  text: string;
}

/** Lee un arbol de carpetas como lo haria una importacion manual (rutas relativas con '/'). */
export function loadTree(rel: string, separator: '/' | '\\' = '/'): LoadedFile[] {
  const base = join(FIXTURES, rel);
  const out: LoadedFile[] = [];
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir).sort()) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else out.push({ path: relative(base, full).split(sep).join(separator), text: readFileSync(full, 'utf8') });
    }
  };
  walk(base);
  return out;
}
