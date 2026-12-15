import { browser } from 'wxt/browser';
import { sha256Hex } from '@claude-handoff/core';
import { parseClaudeCoworkImport } from '@claude-handoff/adapter-claude-cowork';
import type { CoworkParseResult, ImportedFile } from '@claude-handoff/adapter-claude-cowork';
import { buildApiTable, unexpectedApis } from '../../lib/apis';
import type { ApiEnv, ApiRow } from '../../lib/apis';
import { declaredBackground, extensionPagesCsp } from '../../lib/env';
import type { ManifestLike } from '../../lib/env';
import { toImportedFiles } from '../../lib/folder-import';
import type { NotRead } from '../../lib/folder-import';
import { WebExportError, buildWebChatExport, describeWebExport } from '../../lib/web-export';
import { buildFullProjectExport } from '../../lib/project-export';
import type { SerializedProjectChat } from '../../lib/project-export';
import type { ProjectFetch } from '../../lib/probe/probe-run';
import { LocalExportError, buildLocalExport, describeLocalExport, parseVersionSignals } from '../../lib/export-panel';
import type { LocalExport } from '../../lib/export-panel';
import { verifyLedgerInvariant } from '../../lib/import-ledger';
import type { LedgerSnapshot } from '../../lib/import-ledger';
import { compareCounts, describeCountComparison } from '../../lib/import-results';
import {
  applyManualWithStatus,
  buildT06Detail,
  composeT06Auto,
  describeT06Line,
  effectiveT06,
  emptyT06Axes,
  failedT06Auto,
  restoreT06,
  serializeT06,
  startNewImport,
  type T06Axes,
} from '../../lib/verdict-state';
import type { FileLike } from '../../lib/folder-import';
import type {
  ContentPingResponse,
  CountersResponse,
  PingResponse,
  Request,
  Sha256Response,
} from '../../lib/messages';
import { analyzeSelection, describeAnalysis } from '../../lib/path-check';
import { cspBlocksFetchProbe, externalResourceOrigins } from '../../lib/network-guard';
import { describeProbeOutcome, sanitizeProbeOutcome } from '../../lib/probe/probe-public';
import { failure, isProbeCategory } from '../../lib/probe/probe-types';
import type { ProbeOutcome } from '../../lib/probe/probe-types';
import type { CspProbeResult } from '../../lib/network-guard';
import { APPROVED, declaredPermissions, diffPermissions, unapprovedPermissions } from '../../lib/permissions';
import { PATH_REDACTION, STORAGE_FORMAT, isLegacyD5Record, legacyD5Detail, legacyT06Detail, publicErrorLabel, publicErrorText, redactPathLikeText } from '../../lib/public-output';
import { TEST_DEFS } from '../../lib/report';
import type { DiagnosticReport, TestResult, TestStatus } from '../../lib/report';
import { compareWithSynthetic, summarize, toPublicImportSummary } from '../../lib/summary';
import type { ImportSummary, SyntheticComparison } from '../../lib/summary';
import { EXPECTED_TEST_ZIP_SHA256, TEST_ZIP_NAME, buildTestZip } from '../../lib/zip-test';

// ---------- utilidades de interfaz ----------
type Child = Node | string | null | undefined;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  for (const c of children) if (c !== null && c !== undefined) e.append(c);
  return e;
}
const btn = (label: string, onClick: () => void | Promise<void>) => {
  const b = el('button', { type: 'button' }, label);
  b.addEventListener('click', () => {
    void Promise.resolve(onClick()).catch((e: unknown) => alert(publicErrorText(e)));
  });
  return b;
};
const manifest = browser.runtime.getManifest() as unknown as ManifestLike;
const ownOrigin = location.origin;
// Tarea 0.5: resultado de la sonda de esta sesion de la pagina. NO se guarda en storage.
let probeOutcome: ProbeOutcome | null = null;
let probeOut: HTMLElement | null = null;

// ---------- estado ----------
const results = new Map<string, TestResult>(TEST_DEFS.map((d) => [d.id, { ...d, status: 'not_run' as TestStatus, detail: '' }]));
let lastImport: { summary: ImportSummary; comparison: SyntheticComparison } | null = null;
let t06Axes: T06Axes = emptyT06Axes();
// D5: ids (T01-T05, T07-T11, P01) restaurados de storage con formato previo a 6.2; su detail no se exporta (frase fija).
const legacyIds = new Set<string>();
// TAREA 5: ultima importacion leida (solo en memoria, nunca se persiste ni se exporta) para aplicarle el recuento externo.
let lastRead: { ledger: LedgerSnapshot; comparison: SyntheticComparison; totalSeen: number } | null = null;
// Fase 2 basica (v0.3.3): resultado de la importacion y ultima exportacion, SOLO en memoria (nunca storage ni informe).
let lastParsedCowork: { parsed: CoworkParseResult; notRead: NotRead[]; imported: ImportedFile[] } | null = null;
let lastLocalExport: LocalExport | null = null;
let lastWebPrompt: string | null = null;
let exportOut: HTMLElement | null = null;
let exportRedactBox: HTMLInputElement | null = null;
let exportSignalsBox: HTMLTextAreaElement | null = null;
let exportPromptSelect: HTMLSelectElement | null = null;
let externalFilesInput: HTMLInputElement | null = null;
let externalErrorsInput: HTMLInputElement | null = null;
let externalLine: HTMLElement | null = null;
let verdictT06Line: HTMLElement | null = null;
let t06Notice: HTMLElement | null = null;
let pendingT06Notice: string | null = null;
const T06_DISCARD_NOTICE = 'Se descarto un registro guardado de T06 porque estaba incompleto o era incoherente. T06 queda sin ejecutar.';
let cspProbe: CspProbeResult | null = null;
let backgroundKindObserved: string | null = null;
let zipInfo: { sha256: string; bytes: number } | null = null;
let apiRows: ApiRow[] = [];
let permissionsSnapshot: unknown = null;
let reportedBrowser: { name: string; version: string } | null = null;
let externalOriginsAtStart: string[] = [];
let externalOriginsNow: string[] = [];
const statusEls = new Map<string, { badge: HTMLElement; detail: HTMLElement }>();

async function persist(): Promise<void> {
  const payload = [...results.values()].map((r) => {
    if (r.id === 'T06') {
      return serializeT06(t06Axes, { id: r.id, status: r.status, detail: r.detail, note: r.note ?? '' });
    }
    // D5: un registro antiguo se reescribe tal cual (sin marca) hasta que se vuelva a ejecutar la prueba.
    if (legacyIds.has(r.id)) return { id: r.id, status: r.status, detail: r.detail, note: r.note ?? '' };
    return { id: r.id, status: r.status, detail: r.detail, note: r.note ?? '', fmt: STORAGE_FORMAT };
  });
  await browser.storage.local.set({ results: payload });
}
function setResult(id: string, status: TestStatus, detail: string, opts?: { keepLegacy?: boolean }): void {
  if (id === 'T06') return; // T06 solo se actualiza por ejes (setT06FromAxes)
  const r = results.get(id);
  if (!r) return;
  // D5: una ejecucion nueva sustituye el detail antiguo -> deja de ser "anterior". Repintar o un veredicto manual
  // (que conserva el texto antiguo dentro del detail) NO lo rehabilitan.
  if (!opts?.keepLegacy) legacyIds.delete(id);
  r.status = status;
  r.detail = detail;
  const ui = statusEls.get(id);
  if (ui) {
    ui.badge.className = `badge s-${status}`;
    ui.badge.textContent = status;
    ui.detail.textContent = detail;
  }
  void persist();
  refreshReport();
}

function paintT06(): void {
  const r = results.get('T06');
  if (!r) return;
  const ui = statusEls.get('T06');
  if (ui) {
    ui.badge.className = `badge s-${r.status}`;
    ui.badge.textContent = r.status;
    ui.detail.textContent = r.detail;
  }
  if (verdictT06Line) {
    verdictT06Line.textContent = describeT06Line(t06Axes, r.status);
  }
}

function setT06FromAxes(axes: T06Axes, opts?: { preserveNote?: boolean }): void {
  const r = results.get('T06');
  if (!r) return;
  const prevManual = t06Axes.manual;
  t06Axes = axes;
  if (axes.legacy) {
    // status/detail ya están en r
  } else {
    const eff = effectiveT06(axes);
    r.status = eff.status as TestStatus;
    r.detail = buildT06Detail(axes);
  }
  paintT06();
  void persist();
  refreshReport();
  if (prevManual && axes.manual === null && !axes.legacy && verdictT06Line) {
    // aviso UI de descarte (no va al JSON)
    const base = verdictT06Line.textContent ?? '';
    if (!base.includes('veredicto manual anterior descartado')) {
      verdictT06Line.textContent = `${base} | veredicto manual anterior descartado`;
    }
  }
}

async function send<T>(req: Request): Promise<T> {
  return (await browser.runtime.sendMessage(req)) as T;
}

function resourceOrigins(): string[] {
  return externalResourceOrigins(performance.getEntriesByType('resource') as PerformanceResourceTiming[], ownOrigin);
}

// ---------- pruebas ----------
async function runPing(): Promise<void> {
  const prev = (await browser.storage.local.get('lastPing'))['lastPing'] as { instanceId?: string } | undefined;
  const r = await send<PingResponse>({ type: 'ping' });
  if (!r?.ok) return setResult('T03', 'fail', 'Respuesta invalida del background (no se muestra su contenido por privacidad).');
  backgroundKindObserved = r.kind;
  const restarted = prev?.instanceId !== undefined && prev.instanceId !== r.instanceId;
  await browser.storage.local.set({ lastPing: { instanceId: r.instanceId, at: new Date().toISOString() } });
  setResult(
    'T03',
    'pass',
    `Background (${r.kind}) respondio. instancia=${r.instanceId.slice(0, 8)} arranques=${r.bgStarts} activo_hace=${Math.round(r.uptimeMs / 1000)}s. ` +
      (prev?.instanceId === undefined ? 'Primer ping.' : restarted ? 'REINICIADO desde el ultimo ping (se suspendio y desperto).' : 'Misma instancia que el ultimo ping.'),
  );
}

async function runStorageRead(): Promise<void> {
  const s = await browser.storage.local.get('t04mark');
  const mark = s['t04mark'] as { at: string; token: string } | undefined;
  if (!mark) return setResult('T04', 'info', 'No hay marca. Pulsa "Escribir marca", luego recarga la extension / reinicia el navegador y vuelve aqui.');
  const age = Math.round((Date.now() - Date.parse(mark.at)) / 1000);
  setResult('T04', 'pass', `Marca encontrada, escrita hace ${age}s (token ${mark.token.slice(0, 8)}). Si la escribiste antes de recargar/reiniciar, la persistencia esta confirmada.`);
}
async function writeMark(): Promise<void> {
  await browser.storage.local.set({ t04mark: { at: new Date().toISOString(), token: crypto.randomUUID() } });
  setResult('T04', 'info', 'Marca escrita. Recarga la extension o reinicia el navegador y reabre esta pagina.');
}

async function runHash(): Promise<void> {
  const expected = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
  const page = await sha256Hex('abc');
  const bg = await send<Sha256Response>({ type: 'sha256', text: 'abc' });
  const ok = page === expected && bg?.ok === true && bg.sha256 === expected;
  setResult('T05', ok ? 'pass' : 'fail', `pagina=${page === expected ? 'ok' : page} background=${bg?.ok ? (bg.sha256 === expected ? 'ok' : bg.sha256) : 'sin respuesta'}`);
}

function currentApiEnv(): ApiEnv {
  const b = browser as unknown as Record<string, unknown>;
  const input = document.createElement('input');
  return {
    showDirectoryPicker: typeof (window as unknown as Record<string, unknown>)['showDirectoryPicker'] === 'function',
    webkitDirectory: 'webkitdirectory' in input,
    cryptoSubtle: typeof crypto?.subtle?.digest === 'function',
    compressionStream: typeof (globalThis as Record<string, unknown>)['CompressionStream'] === 'function',
    createObjectURL: typeof URL.createObjectURL === 'function',
    clipboardWriteText: typeof navigator.clipboard?.writeText === 'function',
    storageLocal: typeof browser.storage?.local?.get === 'function',
    permissionsApi: typeof browser.permissions?.getAll === 'function',
    sidePanel: typeof b['sidePanel'] !== 'undefined',
    sidebarAction: typeof b['sidebarAction'] !== 'undefined',
    downloads: typeof b['downloads'] !== 'undefined',
    scripting: typeof b['scripting'] !== 'undefined',
    connectNative: typeof (browser.runtime as unknown as Record<string, unknown>)['connectNative'] === 'function',
  };
}
function runApis(): void {
  apiRows = buildApiTable(currentApiEnv());
  const bad = unexpectedApis(apiRows);
  setResult('T08', bad.length === 0 ? 'pass' : 'fail', bad.length === 0 ? `${apiRows.length} filas registradas; ninguna contradice el diseno.` : `Inesperado: ${bad.map((r) => r.id).join(', ')}`);
  renderApiTable();
}

function runPermissionsCheck(): void {
  const extra = unapprovedPermissions(manifest);
  setResult('P01', extra.length === 0 ? 'pass' : 'fail', extra.length === 0 ? 'El manifiesto declara exactamente la lista aprobada.' : `Declarado fuera de la lista aprobada: ${extra.join(', ')}`);
}

async function runContentCheck(): Promise<void> {
  const counters = await send<CountersResponse>({ type: 'get-counters' });
  let tabsFound = 0;
  let replies = 0;
  let detail = '';
  try {
    const tabs = await browser.tabs.query({ url: 'https://claude.ai/*' });
    tabsFound = tabs.length;
    for (const t of tabs) {
      if (t.id === undefined) continue;
      try {
        const r = (await browser.tabs.sendMessage(t.id, { type: 'ping-content' })) as ContentPingResponse | undefined;
        if (r?.ok) {
          replies++;
          detail += ` [pestana respondio: origen=${r.origin} estado=${r.readyState} v${r.scriptVersion}]`;
        }
      } catch (e) {
        detail += ` [pestana ${t.id}: sin respuesta (categoria: ${publicErrorLabel(e)})]`;
      }
    }
  } catch (e) {
    detail += ` consulta de pestanas fallo (categoria: ${publicErrorLabel(e)})`;
  }
  const loads = counters?.ok ? counters.contentLoads : 0;
  if (replies > 0) setResult('T09', 'pass', `Pestanas claude.ai: ${tabsFound}, respuestas: ${replies}. Cargas registradas por el background: ${loads}.${detail}`);
  else if (loads > 0) setResult('T09', 'info', `El script se cargo ${loads} vez/veces (origen ${counters?.ok ? counters.lastContentOrigin : '?'}) pero ahora no responde ninguna pestana abierta.${detail}`);
  else setResult('T09', 'not_run', `Sin pestanas claude.ai que respondan. Abre https://claude.ai (basta la pantalla de inicio, sin sesion), recarga si ya estaba abierta y vuelve a pulsar.${detail}`);
}

/** Tarea 0.5: la pagina solo ORQUESTA. La peticion la hace el script de contenido; aqui solo llega un informe de forma. */
async function runProbeFromPage(): Promise<void> {
  const setOutcome = (o: ProbeOutcome): void => {
    probeOutcome = o;
    if (probeOut) probeOut.textContent = describeProbeOutcome(o);
    refreshReport();
  };
  if (probeOut) probeOut.textContent = 'Ejecutando sonda...';
  try {
    if (!(await browser.permissions.contains({ origins: ['https://claude.ai/*'] }))) return setOutcome(failure('permission_missing'));
  } catch {
    return setOutcome(failure('permission_missing'));
  }
  let tabs: { id?: number }[] = [];
  try {
    tabs = await browser.tabs.query({ url: 'https://claude.ai/chat/*' });
  } catch {
    return setOutcome(failure('content_unreachable'));
  }
  if (tabs.length === 0) return setOutcome(failure('no_chat_tab'));
  if (tabs.length > 1) return setOutcome(failure('multiple_chat_tabs'));
  const id = tabs[0]?.id;
  if (id === undefined) return setOutcome(failure('content_unreachable'));
  let raw: unknown;
  try {
    raw = await browser.tabs.sendMessage(id, { type: 'probe-run' });
  } catch {
    return setOutcome(failure('content_unreachable'));
  }
  setOutcome(sanitizeProbeOutcome(raw)); // lo que vuelve del otro contexto se RECONSTRUYE desde listas cerradas
}

async function runCspProbe(): Promise<void> {
  cspProbe = await cspBlocksFetchProbe({
    fetchFn: (u) => fetch(u),
    onViolation: (cb) => {
      const h = () => cb();
      document.addEventListener('securitypolicyviolation', h);
      return () => document.removeEventListener('securitypolicyviolation', h);
    },
  });
  evaluateNetwork();
}
function evaluateNetwork(): void {
  externalOriginsNow = resourceOrigins();
  const newOrigins = externalOriginsNow.filter((o) => !externalOriginsAtStart.includes(o));
  const importDone = lastImport !== null;
  if (!cspProbe) return setResult('T11', 'not_run', 'Ejecuta la comprobacion automatica o la importacion.');
  if (!cspProbe.blocked) return setResult('T11', 'fail', `La CSP NO bloqueo la sonda: ${cspProbe.detail}`);
  if (newOrigins.length > 0) return setResult('T11', 'fail', `Aparecieron recursos hacia otros origenes: ${newOrigins.join(', ')}`);
  setResult(
    'T11',
    importDone ? 'pass' : 'info',
    `CSP connect-src 'none' activa (${cspProbe.detail} Eventos de violacion: ${cspProbe.violationEvents}). Origenes externos observados: ${externalOriginsNow.length}. ` +
      (importDone ? 'Importacion ejecutada sin trafico externo.' : 'Falta ejecutar la importacion (T06) para cerrar la prueba.'),
  );
}

// ---------- deteccion preventiva de rutas largas (R-RUTAS capa 1; informativa, NUNCA bloquea) ----------
let ledgerLine: HTMLElement | null = null;
let pathPanel: HTMLElement | null = null;
let pathInput: HTMLInputElement | null = null;
/** Recalcula y pinta el analisis de rutas. Solo muestra numeros y mensajes; no se exporta al informe JSON. */
function renderPathAnalysis(input: HTMLInputElement): void {
  if (!pathPanel) return;
  try {
    const paths = Array.from(input.files ?? []).map((f) => (f as unknown as FileLike).webkitRelativePath || f.name);
    const lines = describeAnalysis(analyzeSelection(paths, pathInput?.value));
    pathPanel.replaceChildren(...lines.map((l) => el('div', {}, l)));
  } catch {
    pathPanel.replaceChildren(el('div', {}, 'No se pudo calcular el presupuesto de rutas. La importacion continua.'));
  }
}

function clearT06Notice(): void {
  pendingT06Notice = null;
  if (t06Notice) {
    t06Notice.textContent = '';
    t06Notice.hidden = true;
  }
}

/**
 * TAREA 5: aplica el recuento externo (archivos encontrados y errores del comando) a la ultima importacion.
 * Recalcula el veredicto AUTOMATICO de T06 con la comparacion real; como cambia el automatico, se reinicia el manual
 * (igual que una importacion nueva). count_matches solo indica que los numeros coinciden, no que la lectura sea correcta.
 */
function applyExternalCount(): void {
  if (!lastRead) {
    alert('Primero importa una carpeta en T06.');
    return;
  }
  const rawFiles = (externalFilesInput?.value ?? '').trim();
  const rawErrors = (externalErrorsInput?.value ?? '').trim();
  // Campo vacio = dato ausente (no 0): sin recuento queda unverified. Errores vacio = 0 solo si hay recuento de archivos.
  const counts = compareCounts({
    externalFiles: rawFiles === '' ? null : Number(rawFiles), // 'abc' o '1.5' -> invalid_external_count (unverified)
    externalErrors: rawErrors === '' ? null : Number(rawErrors),
    extensionSeen: lastRead.totalSeen,
  });
  if (externalLine) externalLine.textContent = `Recuento externo: ${describeCountComparison(counts)} (la coincidencia no demuestra lectura correcta)`;
  const auto = composeT06Auto({ ledger: lastRead.ledger, comparison: lastRead.comparison, totalSeen: lastRead.totalSeen, counts });
  setT06FromAxes(startNewImport(t06Axes, auto));
}

async function runImport(input: HTMLInputElement, out: HTMLElement): Promise<void> {
  const files = Array.from(input.files ?? []) as unknown as FileLike[];
  if (files.length === 0) return;
  lastRead = null; // TAREA 5: un recuento externo anterior no aplica a una importacion nueva
  clearLocalExport(); // una importacion nueva invalida la exportacion anterior
  if (externalFilesInput) externalFilesInput.value = '';
  if (externalErrorsInput) externalErrorsInput.value = '';
  if (externalLine) externalLine.textContent = 'Recuento externo: (sin aplicar)';
  clearT06Notice(); // una nueva importacion sustituye al registro descartado que motivo el aviso
  if (pathInput) pathInput.value = ''; // otra seleccion: la ruta indicada antes ya no aplica
  renderPathAnalysis(input);
  if (!cspProbe) await runCspProbe(); // la guarda de red se comprueba ANTES de tocar ningun fichero
  const before = resourceOrigins();
  const read = await toImportedFiles(files);
  if (ledgerLine) {
    // Contadores temporales de diagnostico (tarea 3); la interfaz definitiva de resultados es de la tarea 4.
    const l = read.ledger;
    const ok = verifyLedgerInvariant(l) && l.totalSeen === read.totalSeen;
    ledgerLine.textContent = `Ledger de lectura: vistos ${l.totalSeen} = leidos ${l.readOk} + sensibles omitidos ${l.skippedSensitive} + demasiado grandes ${l.tooLarge} + errores de lectura ${l.readError} (${ok ? 'invariante OK' : 'INVARIANTE NO CUMPLIDO'}).`;
  }
  try {
    const parsed = await parseClaudeCoworkImport(read.imported);
    const summary = summarize(parsed, read.notRead.length, read.totalSeen);
    const comparison = compareWithSynthetic(summary);
    // TAREA 6.1: solo la version publica (sin sessionIds reales) se guarda, se muestra y se exporta
    lastImport = { summary: toPublicImportSummary(summary, comparison), comparison };
    const after = resourceOrigins();
    out.textContent = JSON.stringify({ summary: lastImport.summary, syntheticComparison: comparison, newExternalOriginsDuringImport: after.filter((o) => !before.includes(o)) }, null, 2);
    // TAREA 4B: veredicto automatico T06 desde ledger + fixture (nunca pass automatico)
    const auto = composeT06Auto({
      ledger: read.ledger,
      comparison,
      totalSeen: read.totalSeen,
    });
    setT06FromAxes(startNewImport(t06Axes, auto));
    lastRead = { ledger: read.ledger, comparison, totalSeen: read.totalSeen };
    lastParsedCowork = { parsed, notRead: read.notRead, imported: read.imported };
    if (exportOut) exportOut.textContent = '(listo para exportar: pulsa "Generar paquete de exportacion")';
  } catch (e) {
    console.error('T06/import processing failed', publicErrorLabel(e)); // nunca el objeto Error (mensaje + pila)
    setT06FromAxes(startNewImport(t06Axes, failedT06Auto('exception')));
    throw e;
  }
  evaluateNetwork();
}

function clearLocalExport(): void {
  lastParsedCowork = null;
  lastLocalExport = null;
  if (exportPromptSelect) exportPromptSelect.replaceChildren();
  if (exportOut) exportOut.textContent = '(importa una carpeta para poder exportar)';
}

/** Exportacion local: el ZIP lleva contenido (es el producto); en pantalla solo numeros y codigos. Nada va a storage ni al informe. */
async function runLocalExport(): Promise<void> {
  if (!exportOut) return;
  if (!lastParsedCowork) {
    exportOut.textContent = 'Nada que exportar: importa primero una carpeta (T06).';
    return;
  }
  try {
    const redact = exportRedactBox ? exportRedactBox.checked : true;
    const sig = parseVersionSignals(exportSignalsBox ? exportSignalsBox.value : '');
    if (!sig.ok) {
      exportOut.textContent = `Senales de version no validas (${sig.code}): corrige el JSON o dejalo vacio. No se genero ningun paquete.`;
      return;
    }
    const out = await buildLocalExport(lastParsedCowork.parsed, lastParsedCowork.notRead, { redact, originals: lastParsedCowork.imported, ...(sig.signals ? { versionSignals: sig.signals } : {}) });
    lastLocalExport = out;
    exportOut.textContent = describeLocalExport(out.summary);
    if (exportPromptSelect) {
      exportPromptSelect.replaceChildren(...out.prompts.map((_, i) => el('option', { value: String(i) }, `sesion-${String(i + 1).padStart(2, '0')}`)));
    }
    download(out.zipName, out.zip, 'application/zip');
  } catch (e) {
    if (e instanceof LocalExportError) {
      exportOut.textContent = 'Nada que exportar: ninguna sesion de la carpeta tiene transcript legible.';
      return;
    }
    console.error('export failed', publicErrorLabel(e)); // nunca el objeto Error
    throw e;
  }
}
async function runWebChatExport(): Promise<void> {
  if (!exportOut) return;
  const fail = (code: string): void => {
    exportOut!.textContent = `No se pudo exportar el chat (${code}). Abre UN solo chat de claude.ai, recarga la pestana y reintenta. No se genero ningun paquete.`;
  };
  const sig = parseVersionSignals(exportSignalsBox ? exportSignalsBox.value : '');
  if (!sig.ok) {
    exportOut.textContent = `Senales de version no validas (${sig.code}): corrige el JSON o dejalo vacio. No se genero ningun paquete.`;
    return;
  }
  exportOut.textContent = 'Exportando chat abierto...';
  let id: number | undefined;
  try {
    if (!(await browser.permissions.contains({ origins: ['https://claude.ai/*'] }))) return fail('permission_missing');
    const tabs = await browser.tabs.query({ url: 'https://claude.ai/chat/*' });
    if (tabs.length === 0) return fail('no_chat_tab');
    if (tabs.length > 1) return fail('multiple_chat_tabs');
    id = tabs[0]?.id;
  } catch {
    return fail('content_unreachable');
  }
  if (id === undefined) return fail('content_unreachable');
  let raw: unknown;
  try {
    raw = await browser.tabs.sendMessage(id, { type: 'chat-export' });
  } catch {
    return fail('content_unreachable');
  }
  const r = raw as { ok?: unknown; detail?: unknown; category?: unknown; originals?: unknown } | undefined;
  if (!r || r.ok !== true) return fail(typeof r?.category === 'string' && isProbeCategory(r.category) ? r.category : 'schema_changed');
  try {
    const okOriginals: { fileName: string | null; bytes: Uint8Array }[] = [];
    const failed: Record<string, number> = {};
    for (const o of Array.isArray(r.originals) ? (r.originals as { fileName?: unknown; ok?: unknown; b64?: unknown; category?: unknown }[]) : []) {
      if (o.ok === true && typeof o.b64 === 'string') {
        const bin = atob(o.b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        okOriginals.push({ fileName: typeof o.fileName === 'string' ? o.fileName : null, bytes });
      } else {
        const c = typeof o.category === 'string' ? o.category : 'network_error';
        failed[c] = (failed[c] ?? 0) + 1;
      }
    }
    const out = await buildWebChatExport(r.detail, { redact: exportRedactBox ? exportRedactBox.checked : true, originals: okOriginals, originalsFailed: failed, ...(sig.signals ? { versionSignals: sig.signals } : {}) });
    lastWebPrompt = out.prompt;
    lastLocalExport = null;
    exportOut.textContent = describeWebExport(out.summary);
    download(out.zipName, out.zip, 'application/zip');
  } catch (e) {
    if (e instanceof WebExportError) return fail('nothing_to_export');
    console.error('web export failed', publicErrorLabel(e));
    throw e;
  }
}
async function runProjectExport(): Promise<void> {
  if (!exportOut) return;
  const fail = (code: string): void => {
    exportOut!.textContent = `No se pudo exportar el proyecto (${code}). Abre la pagina de UN proyecto de claude.ai (la direccion empieza por claude.ai/project/), recarga la pestana y reintenta. No se genero ningun paquete.`;
  };
  exportOut.textContent = 'Exportando proyecto abierto...';
  let id: number | undefined;
  try {
    if (!(await browser.permissions.contains({ origins: ['https://claude.ai/*'] }))) return fail('permission_missing');
    const tabs = await browser.tabs.query({ url: ['https://claude.ai/project/*', 'https://claude.ai/projects/*'] });
    if (tabs.length === 0) return fail('no_project_tab');
    if (tabs.length > 1) return fail('multiple_project_tabs');
    id = tabs[0]?.id;
  } catch {
    return fail('content_unreachable');
  }
  if (id === undefined) return fail('content_unreachable');
  let raw: unknown;
  try {
    raw = await browser.tabs.sendMessage(id, { type: 'project-export' });
  } catch {
    return fail('content_unreachable');
  }
  const r = raw as { ok?: unknown; parts?: unknown; category?: unknown } | undefined;
  if (!r || r.ok !== true || typeof r.parts !== 'object' || r.parts === null) return fail(typeof r?.category === 'string' ? r.category : 'schema_changed');
  const redact = exportRedactBox ? exportRedactBox.checked : true;
  try {
    const out = await buildFullProjectExport(
      r.parts as ProjectFetch & { chats?: SerializedProjectChat[] },
      (detail, o) => buildWebChatExport(detail, { redact, originals: o.originals, originalsFailed: o.originalsFailed }),
      { redact },
    );
    exportOut.textContent = out.summary;
    download(out.zipName, out.zip, 'application/zip');
  } catch (e) {
    console.error('project export failed', publicErrorLabel(e));
    return fail('export_failed');
  }
}
async function copyContinuationPrompt(): Promise<void> {
  if (!lastLocalExport && lastWebPrompt !== null) {
    await navigator.clipboard.writeText(lastWebPrompt);
    return;
  }
  if (!lastLocalExport || !exportPromptSelect) {
    alert('Primero genera el paquete de exportacion.');
    return;
  }
  const prompt = lastLocalExport.prompts[Number(exportPromptSelect.value) || 0];
  if (prompt === undefined) return;
  await navigator.clipboard.writeText(prompt);
  alert('Prompt de continuacion copiado (solo numeros y codigos; el contenido va en el ZIP).');
}

function download(name: string, bytes: Uint8Array | string, mime: string): void {
  const blob = new Blob([bytes as BlobPart], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = el('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

async function makeZip(out: HTMLElement): Promise<void> {
  const z = await buildTestZip();
  zipInfo = { sha256: z.sha256, bytes: z.bytes.length };
  const match = z.sha256 === EXPECTED_TEST_ZIP_SHA256;
  out.textContent = `${TEST_ZIP_NAME}\nbytes: ${z.bytes.length}\nSHA-256 generado: ${z.sha256}\nSHA-256 esperado:  ${EXPECTED_TEST_ZIP_SHA256}\n${match ? 'COINCIDE con el esperado.' : 'NO COINCIDE con el esperado.'}\nVerifica el archivo descargado en PowerShell:\n  Get-FileHash .\\${TEST_ZIP_NAME} -Algorithm SHA256`;
  download(TEST_ZIP_NAME, z.bytes, 'application/zip');
  setResult('T07', match ? 'info' : 'fail', match ? `ZIP generado con el hash esperado. Falta tu comprobacion: el hash del archivo descargado debe ser ${z.sha256.slice(0, 16)}... (marca pass si coincide).` : 'El hash generado no coincide con el esperado.');
}

// ---------- informe ----------
/**
 * TAREA 6.2: `detail` y `note` salen del informe SIEMPRE por el redactor de rutas (deteccion aproximada).
 * Solo se redacta la COPIA exportada: el texto guardado en storage y el campo de la nota no se modifican.
 */
function publicTests(): { tests: TestResult[]; redactions: number } {
  let redactions = 0;
  const tests = [...results.values()].map((r) => {
    const out: TestResult = { ...r };
    // D2: T06 antiguo restaurado de storage -> frase fija (el detalle original no se exporta)
    // D5: T01-T05, T07-T11 y P01 antiguos (sin marca de formato 6.2) -> frase fija con el estado
    const raw =
      r.id === 'T06'
        ? t06Axes.legacy
          ? legacyT06Detail(r.status)
          : r.detail
        : legacyIds.has(r.id) && r.detail !== ''
          ? legacyD5Detail(r.id, r.status)
          : r.detail;
    const d = redactPathLikeText(raw);
    out.detail = d.text;
    redactions += d.count;
    if (r.note !== undefined) {
      const n = redactPathLikeText(r.note);
      out.note = n.text;
      redactions += n.count;
    }
    return out;
  });
  return { tests, redactions };
}

function buildReport(): DiagnosticReport {
  const d = declaredPermissions(manifest);
  const pub = publicTests();
  return {
    schema: 'claude-handoff-diagnostics/1',
    generatedAt: new Date().toISOString(),
    extension: {
      name: manifest.name ?? '',
      version: manifest.version ?? '',
      manifestVersion: manifest.manifest_version ?? 0,
      geckoId: manifest.browser_specific_settings?.gecko?.id ?? null,
      backgroundDeclared: declaredBackground(manifest),
      csp: extensionPagesCsp(manifest),
    },
    environment: {
      userAgent: navigator.userAgent,
      reportedBrowser,
      platform: (navigator as unknown as { userAgentData?: { platform?: string } }).userAgentData?.platform ?? navigator.platform,
      backgroundKindObserved,
    },
    permissions: { approved: APPROVED, declared: d, snapshotGranted: permissionsSnapshot },
    apis: apiRows,
    tests: pub.tests,
    importSummary: lastImport?.summary ?? null,
    syntheticComparison: lastImport?.comparison ?? null,
    network: { cspProbe, externalResourceOrigins: externalOriginsNow },
    zipTest: zipInfo,
    probe: probeOutcome,
    notes: [
      'Este informe no contiene rutas de archivos, contenido de conversaciones ni credenciales.',
      'Los identificadores de sesion no se exportan (importSummary.sessionIds va vacio salvo en el fixture sintetico).',
      'Zen es experimental: no valida Firefox.',
      'Las notas de cada prueba son texto libre escrito por el usuario: no se pueden garantizar libres de datos personales.',
      ...(pub.redactions > 0 ? [`Se omitieron ${pub.redactions} fragmentos con forma de ruta en detalles o notas (deteccion aproximada; ${PATH_REDACTION}).`] : []),
    ],
  };
}
let reportPre: HTMLElement | null = null;
function refreshReport(): void {
  if (reportPre) reportPre.textContent = JSON.stringify(buildReport(), null, 2);
}

// ---------- render ----------
function renderApiTable(): void {
  const host = document.getElementById('api-table');
  if (!host) return;
  host.replaceChildren(
    el('table', {}, el('tr', {}, el('th', {}, 'API'), el('th', {}, 'Presente'), el('th', {}, 'Nota')),
      ...apiRows.map((r) => el('tr', {}, el('td', {}, r.label), el('td', {}, r.present ? 'si' : 'no'), el('td', { class: 'muted' }, `${r.gate === 'permission-not-requested' ? '[permiso no solicitado] ' : ''}${r.note}`)))),
  );
}

async function renderPermissions(host: HTMLElement): Promise<void> {
  const d = declaredPermissions(manifest);
  let granted = { permissions: [] as string[], origins: [] as string[] };
  try {
    const g = await browser.permissions.getAll();
    granted = { permissions: [...(g.permissions ?? [])].sort(), origins: [...(g.origins ?? [])].sort() };
  } catch (e) {
    host.append(el('div', { class: 'banner bad' }, `permissions.getAll fallo (categoria: ${publicErrorLabel(e)})`));
  }
  permissionsSnapshot = granted;
  const diff = diffPermissions({ permissions: d.permissions, origins: d.origins }, granted);
  const list = (a: string[]) => (a.length ? a.join(', ') : '(ninguno)');
  const claudeGranted = await browser.permissions.contains({ origins: ['https://claude.ai/*'] }).catch(() => false);
  host.replaceChildren(
    el('table', {}, el('tr', {}, el('th', {}, ''), el('th', {}, 'Permisos de API'), el('th', {}, 'Origenes (hosts)')),
      el('tr', {}, el('td', {}, 'Aprobados (decision del usuario)'), el('td', {}, list(APPROVED.permissions)), el('td', {}, list(APPROVED.origins))),
      el('tr', {}, el('td', {}, 'Declarados en el manifiesto'), el('td', {}, list(d.permissions)), el('td', {}, list(d.origins))),
      el('tr', {}, el('td', {}, 'Opcionales declarados'), el('td', {}, list(d.optional.permissions)), el('td', {}, list(d.optional.origins))),
      el('tr', {}, el('td', {}, 'Scripts de contenido en'), el('td', {}, '-'), el('td', {}, list(d.contentScriptMatches))),
      el('tr', {}, el('td', {}, 'CONCEDIDOS ahora (permissions.getAll)'), el('td', {}, list(granted.permissions)), el('td', {}, list(granted.origins))),
      el('tr', {}, el('td', {}, 'Declarados pero NO concedidos'), el('td', {}, list(diff.declaredNotGranted.permissions)), el('td', {}, list(diff.declaredNotGranted.origins))),
      el('tr', {}, el('td', {}, 'Concedidos pero NO declarados'), el('td', {}, list(diff.grantedNotDeclared.permissions)), el('td', {}, list(diff.grantedNotDeclared.origins)))),
    el('div', { class: `banner ${claudeGranted ? 'ok' : 'bad'}` }, claudeGranted ? 'Acceso a https://claude.ai/*: CONCEDIDO.' : 'Acceso a https://claude.ai/*: NO concedido (en Firefox puede requerir concederlo a mano).'),
    el('div', { class: 'row' }, btn('Solicitar acceso a claude.ai', async () => {
      const ok = await browser.permissions.request({ origins: ['https://claude.ai/*'] }).catch((e: unknown) => `error (categoria: ${publicErrorLabel(e)})`);
      alert(`Resultado de la solicitud: ${String(ok)}`);
      await renderPermissions(host);
    }), btn('Actualizar', () => renderPermissions(host))),
  );
  refreshReport();
}

function testCard(id: string, controls: HTMLElement[], extra?: HTMLElement): HTMLElement {
  const r = results.get(id)!;
  const badge = el('span', { class: `badge s-${r.status}` }, r.status);
  const detail = el('div', { class: 'muted mono' }, r.detail);
  statusEls.set(id, { badge, detail });
  const manual = ['T01', 'T02', 'T10', 'T07', 'T04', 'T03', 'T06', 'T09', 'T11'].includes(id);
  let marks: HTMLElement | null = null;
  if (manual) {
    if (id === 'T06') {
      const na = el('button', { type: 'button', disabled: 'true', title: 'No disponible para T06 en 4B' }, 'No disponible para T06 en 4B');
      marks = el('div', { class: 'row' }, el('span', { class: 'muted' }, 'Tu veredicto:'),
        btn('pass', () => {
          const r = results.get('T06')!;
          const { axes, rejected } = applyManualWithStatus(t06Axes, r.status, 'pass');
          if (rejected) {
            alert('No se puede aplicar PASS manual sobre un FAIL legacy de T06.');
            return;
          }
          setT06FromAxes(axes);
        }),
        btn('fail', () => {
          const r = results.get('T06')!;
          const { axes, rejected } = applyManualWithStatus(t06Axes, r.status, 'fail');
          if (rejected) return;
          setT06FromAxes(axes);
        }),
        na,
      );
    } else {
      marks = el('div', { class: 'row' }, el('span', { class: 'muted' }, 'Tu veredicto:'), btn('pass', () => setResult(id, 'pass', `${results.get(id)!.detail} [veredicto manual: pass]`, { keepLegacy: true })), btn('fail', () => setResult(id, 'fail', `${results.get(id)!.detail} [veredicto manual: fail]`, { keepLegacy: true })), btn('n/a', () => setResult(id, 'n_a', results.get(id)!.detail, { keepLegacy: true })));
    }
  }
  const note = el('input', { type: 'text', placeholder: 'Nota (opcional)', value: r.note ?? '' });
  note.addEventListener('change', () => {
    r.note = (note as HTMLInputElement).value;
    void persist();
    refreshReport();
  });
  return el('div', { class: 'card', id: `card-${id}` },
    el('div', { class: 'row' }, el('strong', {}, `${id} - ${r.name}`), el('span', { class: 'muted' }, `(${r.mode})`), badge),
    detail,
    el('div', { class: 'row' }, ...controls),
    extra ?? null,
    marks,
    el('div', { class: 'row' }, note),
  );
}

async function main(): Promise<void> {
  const app = document.getElementById('app')!;
  // restaurar estados
  const stored = (await browser.storage.local.get('results'))['results'] as unknown[] | undefined;
  for (const s of stored ?? []) {
    if (typeof s !== 'object' || s === null) continue;
    const rec = s as { id?: string };
    if (rec.id === 'T06') {
      const restored = restoreT06(s);
      const r = results.get('T06');
      if (!r) continue;
      t06Axes = restored.axes;
      r.status = restored.status;
      r.detail = restored.detail;
      r.note = restored.note;
      if (restored.discarded) {
        pendingT06Notice = T06_DISCARD_NOTICE; // aviso visible; no incluye rutas ni detalles internos
        if (restored.warning) console.warn(restored.warning);
      }
      continue;
    }
    const r = results.get(rec.id ?? '');
    if (r && typeof (s as { status?: unknown }).status === 'string') {
      const sr = s as { status: TestStatus; detail?: string; note?: string; fmt?: unknown };
      Object.assign(r, { status: sr.status, detail: sr.detail ?? '', note: sr.note ?? '' });
      if (isLegacyD5Record(r.id, sr.fmt)) legacyIds.add(r.id);
    }
  }
  externalOriginsAtStart = resourceOrigins();
  try {
    const info = await (browser.runtime as unknown as { getBrowserInfo?: () => Promise<{ name: string; version: string }> }).getBrowserInfo?.();
    reportedBrowser = info ? { name: info.name, version: info.version } : null;
  } catch {
    reportedBrowser = null;
  }

  const csp = extensionPagesCsp(manifest);
  const cspOk = (csp ?? '').includes("connect-src 'none'");
  const permsHost = el('div', {});
  const runAutoChecks = async (): Promise<void> => {
    runPermissionsCheck();
    runApis();
    await runPing();
    await runHash();
    await runStorageRead();
    await runCspProbe();
    await renderPermissions(permsHost);
  };
  const importOut = el('pre', { class: 'mono' }, '(sin importar)');
  const zipOut = el('pre', { class: 'mono' }, '(sin generar)');
  const fileInput = el('input', { type: 'file', webkitdirectory: '', multiple: '' }) as HTMLInputElement;
  fileInput.addEventListener('change', () => void runImport(fileInput, importOut).catch((e: unknown) => alert(publicErrorText(e))));
  pathPanel = el('div', { class: 'muted', id: 'path-panel' }, 'Rutas: selecciona una carpeta para estimar el presupuesto de ruta.');
  pathInput = el('input', { type: 'text', id: 'folder-path', placeholder: 'Ruta absoluta de la carpeta (opcional)' }) as HTMLInputElement;
  const pathBox = el('div', { id: 'path-box' },
    el('div', { class: 'row' }, el('span', { class: 'muted' }, 'Prevencion de rutas largas:'), pathInput, btn('Calcular margen', () => renderPathAnalysis(fileInput))),
    el('div', { class: 'muted' }, 'Opcional: pega la ruta de la carpeta (Explorador: Mayus + clic derecho > Copiar como ruta de acceso). Solo se usa su longitud en esta pagina; no se guarda ni se exporta.'),
    pathPanel,
  );
  ledgerLine = el('div', { class: 'muted', id: 'ledger-line' }, 'Ledger de lectura: (sin importar)');
  verdictT06Line = el('div', { class: 'muted mono', id: 'verdict-t06' }, 'T06 veredicto: (sin importar)');
  t06Notice = el('div', { class: 'banner', id: 'notice-t06', role: 'status' }, pendingT06Notice ?? '');
  if (!pendingT06Notice) t06Notice.hidden = true;
  externalFilesInput = el('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', id: 'external-files', placeholder: 'Archivos encontrados' }) as HTMLInputElement;
  externalErrorsInput = el('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', id: 'external-errors', placeholder: 'Errores del comando' }) as HTMLInputElement;
  externalLine = el('div', { class: 'muted', id: 'external-line' }, 'Recuento externo: (sin aplicar)');
  const externalBox = el('div', { id: 'external-box' },
    el('div', { class: 'muted' }, 'Recuento externo (opcional, tras importar): cuenta los archivos de la carpeta con un comando de tu sistema y escribe aqui solo los dos numeros. El texto literal del comando validado en la fase A esta registrado como NO RECUPERADO (ver docs/phase-0/faseA-validacion-comando-recuento.md); no se ofrece ningun comando como validado. Solo Windows PowerShell 5.1 se probo; PowerShell 7 no. Con errores del comando mayores que 0 el resultado es unverified.'),
    el('div', { class: 'row' }, externalFilesInput, externalErrorsInput, btn('Aplicar recuento externo', () => applyExternalCount())),
    externalLine,
  );
  const importExtra = el('div', {}, t06Notice, pathBox, ledgerLine, externalBox, verdictT06Line, importOut);
  exportRedactBox = el('input', { type: 'checkbox', id: 'export-redact', checked: '' }) as HTMLInputElement;
  exportRedactBox.checked = true;
  exportSignalsBox = el('textarea', { id: 'export-signals', rows: '3', placeholder: '{"<versionId>": {"claudeMarkedFinal": true, "userAccepted": true}}' }) as HTMLTextAreaElement;
  exportPromptSelect = el('select', { id: 'export-prompt-session' }) as HTMLSelectElement;
  exportOut = el('pre', { class: 'mono', id: 'export-out' }, '(importa una carpeta para poder exportar)');
  reportPre = el('pre', { class: 'mono' }, '');
  probeOut = el('pre', { class: 'mono', id: 'probe-out' }, '(sonda no ejecutada)');

  app.append(
    el('h1', {}, 'Claude Handoff - diagnostico (tarea 0.4)'),
    el('div', { class: 'muted' }, `Version ${manifest.version} - ${manifest.name}`),
    el('div', { class: `banner ${cspOk ? 'ok' : 'bad'}` }, cspOk ? `Seguridad: esta pagina NO puede abrir conexiones de red (CSP: ${csp}).` : `ATENCION: la CSP no incluye connect-src 'none' (${csp ?? 'sin CSP'}).`),
    el('div', { class: 'banner' }, 'Esta extension no sube nada y esta pagina no usa la red. La importacion de carpeta funciona 100 % en local (usa SOLO la carpeta sintetica del repositorio). La unica lectura de claude.ai es la sonda 0.5: solo se ejecuta al pulsar su boton, la hace el script de contenido (maximo 2 peticiones GET al propio claude.ai) y aqui solo llega un informe de numeros, sin contenido. Usala SOLO con un chat de prueba tuyo.'),
    el('h2', {}, 'Entorno'),
    el('pre', { class: 'mono' }, `${navigator.userAgent}\nnavegador segun runtime.getBrowserInfo: ${reportedBrowser ? `${reportedBrowser.name} ${reportedBrowser.version}` : '(no disponible: normal en Chrome)'}\nmanifest_version: ${manifest.manifest_version}   background declarado: ${declaredBackground(manifest)}   id gecko: ${manifest.browser_specific_settings?.gecko?.id ?? '(n/a)'}`),
    el('h2', {}, 'Permisos (declarados vs concedidos)'),
    permsHost,
    el('h2', {}, 'Pruebas'),
    el('div', { class: 'row' }, btn('Ejecutar comprobaciones automaticas', runAutoChecks)),
    testCard('T01', []),
    testCard('T02', []),
    testCard('T03', [btn('Ping al background', runPing)]),
    testCard('T04', [btn('Escribir marca', writeMark), btn('Leer marca', runStorageRead)]),
    testCard('T05', [btn('Calcular SHA-256', runHash)]),
    testCard('T06', [fileInput], importExtra),
    testCard('T07', [btn('Generar y descargar ZIP de prueba', () => makeZip(zipOut)), btn('Descargar JSON de diagnostico', () => download('claude-handoff-diagnostico.json', JSON.stringify(buildReport(), null, 2), 'application/json'))], zipOut),
    testCard('T08', [btn('Registrar APIs', runApis)], el('div', { id: 'api-table' })),
    testCard('T09', [btn('Comprobar pestanas claude.ai', runContentCheck)]),
    testCard('T10', []),
    testCard('T11', [btn('Comprobar bloqueo de red (sonda data:)', runCspProbe)]),
    testCard('P01', [btn('Comprobar permisos', runPermissionsCheck)]),
    el('h2', {}, 'Sonda de claude.ai (tarea 0.5)'),
    el('div', { class: 'muted' }, 'Abre en claude.ai UN solo chat de prueba (https://claude.ai/chat/...) y pulsa. Solo lectura, sin reintentos, sin guardar nada. El resultado vive solo en esta pagina y se incluye en el informe de abajo.'),
    el('div', { class: 'row' }, btn('Ejecutar sonda en el chat abierto', runProbeFromPage)),
    probeOut,
    el('h2', {}, 'Exportacion local (Fase 2 basica)'),
    el('div', { class: 'muted' }, 'Usa la carpeta ya importada en T06, sin salir de este equipo: genera un ZIP con el historial completo, los eventos de herramientas, CONTINUAR.md y un prompt de continuacion. El ZIP SI contiene el contenido de las sesiones (es el producto): guardalo y compartelo con cuidado. Por defecto se redactan secretos en la copia (heuristica, no exhaustiva: revisa antes de compartir). Esta pagina solo muestra numeros y codigos; nada se guarda en storage ni entra en el informe de diagnostico.'),
    el('div', { class: 'row' }, el('label', {}, exportRedactBox, ' Redactar secretos (recomendado)'), btn('Generar paquete de exportacion', runLocalExport), btn('Exportar chat abierto de claude.ai', runWebChatExport), btn('Exportar proyecto abierto de claude.ai', runProjectExport)),
    el('details', {}, el('summary', {}, 'Avanzado: senales de version final (opcional)'), el('div', { class: 'muted' }, 'JSON {versionId: {claudeMarkedFinal, userAccepted, usedByLaterTool, validatedLater}} con booleanos. Vacio = sin senales (la version final queda no determinada). Solo una senal explicita de Claude o tuya determina la final. CONTINUAR.md sigue mostrando solo recuentos.'), exportSignalsBox),
    el('div', { class: 'row' }, el('span', { class: 'muted' }, 'Prompt de continuacion de:'), exportPromptSelect, btn('Copiar prompt de continuacion', copyContinuationPrompt)),
    exportOut,
    el('h2', {}, 'Informe de diagnostico'),
    el('div', { class: 'muted' }, 'No contiene rutas ni contenido de tus archivos. Las notas son texto libre tuyo: no escribas en ellas rutas, nombres ni contenido (las rutas detectadas se omiten, pero la deteccion es aproximada). Revisalo antes de compartirlo.'),
    el('div', { class: 'row' }, btn('Copiar al portapapeles', async () => {
      await navigator.clipboard.writeText(JSON.stringify(buildReport(), null, 2));
      alert('Copiado.');
    }), btn('Descargar JSON', () => download('claude-handoff-diagnostico.json', JSON.stringify(buildReport(), null, 2), 'application/json'))),
    reportPre,
  );
  apiRows = buildApiTable(currentApiEnv());
  renderApiTable();
  await renderPermissions(permsHost);
  for (const [id, r] of results) {
    if (id === 'T06') {
      paintT06();
      continue;
    }
    setResult(id, r.status, r.detail, { keepLegacy: true }); // repinta lo restaurado
  }
  refreshReport();
  // El popup abre esta pagina con `#auto` para lanzar las comprobaciones automaticas.
  if (location.hash === '#auto') void runAutoChecks();
}

void main();
