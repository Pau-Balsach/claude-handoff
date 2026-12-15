import { zipSync } from 'fflate';
import { sha256Hex } from '@claude-handoff/core';

// Componentes locales fijos: el ZIP guarda hora local DOS, asi el hash no depende de la zona horaria.
const MTIME = new Date(2026, 0, 1, 0, 0, 0);
const enc = (s: string) => new TextEncoder().encode(s);

export const TEST_ZIP_NAME = 'claude-handoff-0.4-test.zip';

export interface TestZip {
  bytes: Uint8Array;
  sha256: string;
  entries: { name: string; sha256: string }[];
}

/** ZIP determinista con contenido 100 % sintetico: el mismo hash en cualquier navegador si todo funciona igual. */
export async function buildTestZip(): Promise<TestZip> {
  const files: Record<string, Uint8Array> = {
    'README.txt': enc('Archivo de prueba sintetico generado localmente por claude-handoff 0.2.0.\n'),
    'data/hello.json': enc('{"hello":"mundo"}\n'),
    'data/unicode.txt': enc('ñandú áéíóú 日本語\n'),
  };
  const input: Record<string, [Uint8Array, { mtime: Date; level: 6 }]> = {};
  for (const [k, v] of Object.entries(files)) input[k] = [v, { mtime: MTIME, level: 6 }];
  const bytes = zipSync(input);
  const entries = await Promise.all(Object.entries(files).map(async ([name, v]) => ({ name, sha256: await sha256Hex(v) })));
  return { bytes, sha256: await sha256Hex(bytes), entries };
}

/** Hash esperado del ZIP de prueba (calculado con fflate; verificado en pruebas con 3 zonas horarias). */
export const EXPECTED_TEST_ZIP_SHA256 = 'bd77c802b1548a4a91b97c34c419e70cf047cd5d9feecfa044a3c4568b2b7245';
