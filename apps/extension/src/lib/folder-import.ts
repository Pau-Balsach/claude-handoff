import { isSensitivePath } from '@claude-handoff/adapter-claude-cowork';
import type { ImportedFile } from '@claude-handoff/adapter-claude-cowork';
import { ImportLedger } from './import-ledger';
import type { LedgerSnapshot } from './import-ledger';

/** Subconjunto de File usado por la importacion (facilita las pruebas sin navegador). */
export interface FileLike {
  name: string;
  size: number;
  webkitRelativePath: string;
  text(): Promise<string>;
  arrayBuffer(): Promise<ArrayBuffer>;
}

export const MAX_READ_BYTES = 5 * 1024 * 1024;
const TEXT_EXT = /\.(json|jsonl|md|txt|csv|tsv|log|ya?ml|toml|xml|html?|js|ts|py|sh|ini)$/i;

export type NotReadReason = 'sensitive_filename' | 'too_large' | 'read_error';
export interface NotRead { path: string; reason: NotReadReason }

export interface FolderImportResult {
  imported: ImportedFile[];
  notRead: NotRead[];
  totalSeen: number;
  /** Registro por archivo (solo contadores). `ledger.totalSeen` debe coincidir con `totalSeen`. */
  ledger: LedgerSnapshot;
}

/**
 * Convierte la seleccion del usuario en ImportedFile[] SIN salir del navegador.
 * - Los ficheros sensibles NO se leen (solo su nombre).
 * - Los ficheros > MAX_READ_BYTES no se leen (se listan).
 * - Nada se envia a ningun sitio: la funcion solo lee y devuelve.
 */
export async function toImportedFiles(files: FileLike[]): Promise<FolderImportResult> {
  const imported: ImportedFile[] = [];
  const notRead: NotRead[] = [];
  const ledger = new ImportLedger();
  let index = -1;
  for (const f of files) {
    index += 1;
    const path = f.webkitRelativePath || f.name;
    if (isSensitivePath(path)) {
      imported.push({ path });
      notRead.push({ path, reason: 'sensitive_filename' });
      ledger.record(index, { status: 'skipped_sensitive' });
      continue;
    }
    if (f.size > MAX_READ_BYTES) {
      imported.push({ path });
      notRead.push({ path, reason: 'too_large' });
      ledger.record(index, { status: 'too_large' });
      continue;
    }
    try {
      if (TEXT_EXT.test(path)) imported.push({ path, text: await f.text() });
      else imported.push({ path, bytes: new Uint8Array(await f.arrayBuffer()) });
      ledger.record(index, { status: 'read' }); // solo tras completar la lectura
    } catch (e: unknown) {
      imported.push({ path });
      notRead.push({ path, reason: 'read_error' });
      ledger.record(index, { status: 'read_error', error: e }); // solo se conserva la categoria del nombre del error
    }
  }
  return { imported, notRead, totalSeen: files.length, ledger: ledger.snapshot() };
}
