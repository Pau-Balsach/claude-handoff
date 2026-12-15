// Soporte comun de las pruebas DOM de la pagina de diagnostico (TAREA 4B.1). No es un test (no coincide con *.test.ts).
// Carga la pagina REAL (src/entrypoints/diagnostics/main.ts) en jsdom con un storage simulado y devuelve utilidades
// para ejercitar sus controles reales. No llama a funciones puras de verdict-state.
import { vi } from 'vitest';

export const tick = (ms = 80): Promise<void> => new Promise((r) => setTimeout(r, ms));

export interface PageHandle {
  /** Contenido de browser.storage.local tras la carga (se actualiza con cada persist()). */
  store: Record<string, unknown>;
  /** Stub de window.alert (avisos de error de la pagina). */
  alert: ReturnType<typeof vi.fn>;
}

export interface LoadOptions {
  /** Valor inicial de storage.local (p. ej. { results: [...] }). */
  preset?: Record<string, unknown>;
  /** Simula navigator.clipboard.writeText (para el boton "Copiar al portapapeles"). */
  clipboard?: (text: string) => Promise<void>;
}

// `wxt/browser` es una dependencia externalizada: vi.resetModules() NO la reevalua y `browser` queda atado al primer
// objeto `chrome` que existio. Por eso el mock se instala UNA sola vez y todas sus funciones leen `currentStore`,
// que cada loadPage() reasigna. Sin esto, cada test posterior de un fichero leia/escribia el storage del primero.
let currentStore: Record<string, unknown> = {};
let chromeInstalled = false;

export function installChrome(store: Record<string, unknown>): void {
  currentStore = store;
  if (chromeInstalled) return;
  chromeInstalled = true;
  const manifest = {
    manifest_version: 3,
    name: 'Claude Handoff',
    version: '0.2.0',
    permissions: ['storage'],
    host_permissions: ['https://claude.ai/*'],
    content_scripts: [{ matches: ['https://claude.ai/*'] }],
    background: { service_worker: 'background.js' },
    content_security_policy: {
      extension_pages: "script-src 'self'; object-src 'self'; connect-src 'none'",
    },
  };
  (globalThis as Record<string, unknown>)['chrome'] = {
    runtime: {
      id: 'x',
      getManifest: () => manifest,
      getURL: (p: string) => `chrome-extension://fake${p}`,
      sendMessage: vi.fn(async () => ({ ok: true })),
      onMessage: { addListener: vi.fn() },
    },
    storage: {
      local: {
        get: vi.fn(async (k?: string | string[]) => {
          const keys = k === undefined ? Object.keys(currentStore) : Array.isArray(k) ? k : [k];
          return Object.fromEntries(keys.filter((x) => x in currentStore).map((x) => [x, currentStore[x]]));
        }),
        set: vi.fn(async (o: Record<string, unknown>) => {
          Object.assign(currentStore, o);
        }),
      },
    },
    permissions: {
      getAll: vi.fn(async () => ({ permissions: ['storage'], origins: ['https://claude.ai/*'] })),
      contains: vi.fn(async () => true),
      request: vi.fn(async () => true),
    },
    tabs: { query: vi.fn(async () => []), sendMessage: vi.fn(), create: vi.fn() },
    action: { onClicked: { addListener: vi.fn() } },
  };
  (globalThis as Record<string, unknown>)['browser'] = undefined;
}

/** Reinicia modulos y DOM, instala los mocks y carga la pagina real. Cada llamada es una pagina nueva. */
export async function loadPage(opts: LoadOptions = {}): Promise<PageHandle> {
  vi.resetModules();
  const store: Record<string, unknown> = { ...(opts.preset ?? {}) };
  installChrome(store);
  const alertMock = vi.fn();
  vi.stubGlobal('alert', alertMock);
  (globalThis as Record<string, unknown>)['fetch'] = vi.fn(async () => {
    throw new TypeError('blocked by CSP');
  });
  Object.defineProperty(navigator, 'clipboard', {
    value: opts.clipboard ? { writeText: opts.clipboard } : undefined,
    configurable: true,
  });
  document.body.innerHTML = '<div id="app"></div>';
  await import('../../src/entrypoints/diagnostics/main');
  await tick(150);
  return { store, alert: alertMock };
}

// ---------- ficheros simulados ----------

export interface MkOptions {
  content?: string;
  /** Tamano declarado (sin reservar memoria): permite simular un fichero mayor que MAX_READ_BYTES. */
  size?: number;
  /** Nombre de error DOM que lanzara text() (simula un fallo de lectura). */
  failWith?: string;
}

export function mkFile(path: string, opts: MkOptions = {}): File {
  const f = new File([opts.content ?? '{}'], path.split('/').pop() ?? path);
  Object.defineProperty(f, 'webkitRelativePath', { value: path });
  if (opts.size !== undefined) Object.defineProperty(f, 'size', { value: opts.size });
  if (opts.failWith) {
    Object.defineProperty(f, 'text', {
      value: async () => {
        throw new DOMException('mensaje', opts.failWith);
      },
    });
  }
  return f;
}

/** Selecciona ficheros en el input real de la tarjeta T06 y espera a que termine la importacion. */
export async function selectFiles(files: File[], wait = 400): Promise<void> {
  const input = document.querySelector('#card-T06 input[type="file"]') as HTMLInputElement | null;
  if (!input) throw new Error('No existe el input de carpeta de T06');
  Object.defineProperty(input, 'files', { value: files, configurable: true });
  input.dispatchEvent(new Event('change'));
  await tick(wait);
}

// ---------- lectura de la interfaz ----------

function card(id: string): HTMLElement {
  const c = document.getElementById(`card-${id}`);
  if (!c) throw new Error(`No existe la tarjeta ${id}`);
  return c;
}

export const badgeOf = (id: string): string => card(id).querySelector('.badge')?.textContent ?? '';
export const detailOf = (id: string): string => card(id).querySelector('.muted.mono')?.textContent ?? '';
export const verdictLine = (): string => document.getElementById('verdict-t06')?.textContent ?? '';
export const ledgerLine = (): string => document.getElementById('ledger-line')?.textContent ?? '';
export const noteInput = (id: string): HTMLInputElement =>
  card(id).querySelector('input[placeholder="Nota (opcional)"]') as HTMLInputElement;

export function noticeT06(): { visible: boolean; text: string } {
  const n = document.getElementById('notice-t06') as HTMLElement | null;
  return { visible: n !== null && !n.hidden && (n.textContent ?? '') !== '', text: n?.textContent ?? '' };
}

export function button(id: string, label: string): HTMLButtonElement {
  const b = Array.from(card(id).querySelectorAll('button')).find((x) => x.textContent === label);
  if (!b) throw new Error(`No existe el boton "${label}" en ${id}`);
  return b as HTMLButtonElement;
}

export async function clickManual(id: string, verdict: 'pass' | 'fail'): Promise<void> {
  button(id, verdict).dispatchEvent(new Event('click'));
  await tick(100);
}

export async function editNote(id: string, value: string): Promise<void> {
  const input = noteInput(id);
  input.value = value;
  input.dispatchEvent(new Event('change'));
  await tick(100);
}

export function storedRecord(store: Record<string, unknown>, id: string): Record<string, unknown> | undefined {
  const list = store['results'] as Record<string, unknown>[] | undefined;
  return list?.find((r) => r['id'] === id);
}

/** Informe JSON que la pagina escribe en su <pre> (refreshReport -> buildReport). */
export function reportFromPage(): unknown {
  const pre = Array.from(document.querySelectorAll('pre')).find((p) =>
    (p.textContent ?? '').includes('"schema": "claude-handoff-diagnostics/1"'),
  );
  if (!pre) throw new Error('No se encontro el informe en la pagina');
  return JSON.parse(pre.textContent ?? '');
}

/** Resumen+comparacion que la pagina muestra tras una importacion (primer <pre> de T06 con JSON). */
export function importOutputFromPage(): { summary: Record<string, unknown>; syntheticComparison: Record<string, unknown> } {
  const pre = Array.from(card('T06').querySelectorAll('pre')).find((p) => (p.textContent ?? '').trim().startsWith('{'));
  if (!pre) throw new Error('La pagina no mostro resultado de importacion');
  return JSON.parse(pre.textContent ?? '') as { summary: Record<string, unknown>; syntheticComparison: Record<string, unknown> };
}
