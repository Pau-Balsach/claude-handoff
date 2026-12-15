// TAREA 6.2 - Verificacion por MUTACION de los canarios de salidas publicas.
// Para cada mutacion: reintroduce UNA fuga concreta en el codigo, ejecuta las pruebas que deben detectarla y exige que
// FALLEN; despues restaura el fichero. Uso:  node tools/mutation-6-2.mjs [--only M3] [--restore]   (M1-M33; M16-M18 cubren D5, TAREA 6.3; M19-M27 cubren la sonda 0.5; M28-M33 cubren 0.5-bis: grafo, niveles de claves y motivos de partial; M34-M40 cubren Fase 2: secretos, exportador y medicion)
// Ejecutar con el arbol limpio. Si se interrumpe a mitad, `--restore` devuelve el fichero a su estado original.
// Solo imprime rutas relativas al repositorio.
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const MAIN = 'apps/extension/src/entrypoints/diagnostics/main.ts';
const SURF = 'apps/extension/test/dom/diagnostics-public-surfaces.test.ts';
const ERRS = 'apps/extension/test/dom/diagnostics-public-errors.test.ts';
const T = (f) => `apps/extension/test/${f}`;

const MUTATIONS = [
  { id: 'M1', surface: 'S-01/S-04/S-05/S-06 (sessionIds reales)', file: MAIN, find: 'lastImport = { summary: toPublicImportSummary(summary, comparison), comparison };', replace: 'lastImport = { summary, comparison };', tests: [SURF, T('dom/diagnostics-privacy-canary.test.ts')] },
  { id: 'M2', surface: 'S-10 (notas sin omitir rutas)', file: MAIN, find: '    tests: pub.tests,\n', replace: '    tests: [...results.values()],\n', tests: [SURF] },
  { id: 'M3', surface: 'S-08 (alert con error crudo)', file: MAIN, find: 'void runImport(fileInput, importOut).catch((e: unknown) => alert(publicErrorText(e)))', replace: 'void runImport(fileInput, importOut).catch((e: unknown) => alert(String(e)))', tests: [ERRS] },
  { id: 'M4', surface: 'S-09 (console con objeto Error)', file: MAIN, find: "console.error('T06/import processing failed', publicErrorLabel(e));", replace: "console.error('T06/import processing failed', e);", tests: [ERRS] },
  { id: 'M5', surface: 'S-03/S-04 (T09 con mensaje de error ajeno)', file: MAIN, find: 'sin respuesta (categoria: ${publicErrorLabel(e)})]`', replace: 'sin respuesta (${String(e)})]`', tests: [SURF] },
  { id: 'M6', surface: 'S-11 (campo nuevo en environment)', file: MAIN, find: '?.platform ?? navigator.platform,\n', replace: '?.platform ?? navigator.platform,\n      href: location.href,\n', tests: [SURF] },
  { id: 'M7', surface: 'S-12 (ruta tecleada a storage)', file: MAIN, find: 'await browser.storage.local.set({ results: payload });', replace: "await browser.storage.local.set({ results: payload, lastPath: pathInput?.value ?? '' });", tests: [SURF] },
  { id: 'M8', surface: 'S-07 (dato extra en el ZIP de prueba)', file: 'apps/extension/src/lib/zip-test.ts', find: "'data/hello.json': enc('{\"hello\":\"mundo\"}\\n'),", replace: "'data/hello.json': enc('{\"hello\":\"mundo\"}\\n'),\n    'data/where.txt': enc(String(globalThis.location?.href)),", tests: [SURF] },
  { id: 'M9', surface: 'S-14 (script de contenido envia la URL completa)', file: 'apps/extension/src/entrypoints/content.ts', find: ".sendMessage({ type: 'content-loaded', origin: location.origin,", replace: ".sendMessage({ type: 'content-loaded', origin: location.href,", tests: [T('unit/content-background-privacy.test.ts')] },
  { id: 'M10', surface: 'S-12/S-13 (background guarda un campo extra del mensaje)', file: 'apps/extension/src/entrypoints/background.ts', find: 'lastContentOrigin: msg.origin });', replace: "lastContentOrigin: msg.origin, lastHref: (msg as unknown as { href?: string }).href });", tests: [T('unit/background-privacy.test.ts')] },
  { id: 'M11', surface: 'S-17 (package-release imprime ruta absoluta)', file: 'tools/package-release.mjs', find: 'console.log(`OK ${zipName}', replace: 'console.log(`OK ${zipPath}', tests: ['tests/tools-output-privacy.test.ts'] },
  { id: 'M12', surface: 'S-16 (env-report imprime el directorio de trabajo)', file: 'tools/env-report.mjs', find: '`Node: ${process.version}`,', replace: '`Node: ${process.version}`,\n    `cwd: ${process.cwd()}`,', tests: ['tests/tools-output-privacy.test.ts'] },
  { id: 'M13', surface: 'S-02 (panel de rutas muestra la ruta tecleada)', file: MAIN, find: 'const lines = describeAnalysis(analyzeSelection(paths, pathInput?.value));', replace: 'const lines = describeAnalysis(analyzeSelection(paths, pathInput?.value));\n    lines.push(String(pathInput?.value));', tests: [SURF] },
  { id: 'M14', surface: 'S-10 (redactor desactivado)', file: 'apps/extension/src/lib/public-output.ts', find: 'text = text.replace(re, () => {\n      count += 1;\n      return PATH_REDACTION;\n    });', replace: 'text = text.replace(re, (m: string) => m);', tests: [T('unit/public-output.test.ts'), SURF] },
  { id: 'M15', surface: 'S-04/S-05 (D2: detail de T06 antiguo exportado tal cual)', file: MAIN, find: '? legacyT06Detail(r.status)\n          : r.detail', replace: '? r.detail\n          : r.detail', tests: [ERRS, T('dom/diagnostics-report-compat.test.ts')] },
  { id: 'M16', surface: 'S-04/S-05/S-06 (D5: detail de T01-T05/T07-T11/P01 antiguo exportado tal cual)', file: MAIN, find: 'legacyIds.has(r.id) && r.detail !== \'\'\n          ? legacyD5Detail(r.id, r.status)\n          : r.detail', replace: 'r.detail', tests: [T('dom/diagnostics-legacy-d5.test.ts')] },
  { id: 'M17', surface: 'S-12 (D5: el registro nuevo se guarda sin marca fmt y se exportaria como "anterior")', file: MAIN, find: "note: r.note ?? '', fmt: STORAGE_FORMAT };", replace: "note: r.note ?? '' };", tests: [T('dom/diagnostics-legacy-d5.test.ts')] },
  { id: 'M18', surface: 'S-04 (D5: un veredicto manual rehabilita el detail antiguo)', file: MAIN, find: "`${results.get(id)!.detail} [veredicto manual: pass]`, { keepLegacy: true }", replace: "`${results.get(id)!.detail} [veredicto manual: pass]`", tests: [T('dom/diagnostics-legacy-d5.test.ts')] },
  // ---- TAREA 0.5: sonda de claude.ai ----
  { id: 'M19', surface: 'S-20 (el informe de forma incluye el titulo del chat)', file: 'apps/extension/src/lib/probe/probe-shape.ts', find: '    schemaVerdict,\n    partialReasons,\n    orgCount: input.orgCount,', replace: '    schemaVerdict,\n    partialReasons,\n    ...({ title: conv?.title ?? null } as object),\n    orgCount: input.orgCount,', tests: [T('unit/probe-shape.test.ts'), T('unit/probe-run.test.ts')] },
  { id: 'M20', surface: 'S-20 (la guardia deja de exigir el origen https://claude.ai)', file: 'apps/extension/src/lib/probe/probe-guard.ts', find: "if (u.origin !== PROBE_ORIGIN || u.protocol !== 'https:' ||", replace: "if (u.protocol !== 'https:' ||", tests: [T('unit/probe-guard.test.ts')] },
  { id: 'M21', surface: 'S-20 (la sonda deja de ser de solo lectura: POST)', file: 'apps/extension/src/lib/probe/probe-guard.ts', find: "        method: 'GET',", replace: "        method: 'POST',", tests: [T('unit/probe-guard.test.ts')] },
  { id: 'M22', surface: 'S-21 (la pagina copia campos ajenos del resultado del contenido)', file: 'apps/extension/src/lib/probe/probe-public.ts', find: '    schemaVerdict: verdict,\n', replace: '    ...(raw as object),\n    schemaVerdict: verdict,\n', tests: [T('unit/probe-public.test.ts'), T('dom/diagnostics-probe.test.ts')] },
  { id: 'M23', surface: 'S-20 (un fallo de red publica el mensaje del error)', file: 'apps/extension/src/lib/probe/probe-guard.ts', find: "    } catch {\n      if (timedOut) return fail('timeout');", replace: "    } catch (e) {\n      if (timedOut) return fail('timeout');\n      return { ok: false, category: 'network_error', status: null, message: String(e) } as unknown as GuardResult;", tests: [T('unit/probe-guard.test.ts'), T('unit/probe-run.test.ts'), T('unit/content-probe.test.ts')] },
  { id: 'M24', surface: 'S-20 (el script de contenido pide red al cargar, sin accion del usuario)', file: 'apps/extension/src/entrypoints/content.ts', find: "    void browser.runtime\n      .sendMessage({ type: 'content-loaded'", replace: "    void fetch('https://claude.ai/api/organizations');\n    void browser.runtime\n      .sendMessage({ type: 'content-loaded'", tests: [T('unit/content-probe.test.ts')] },
  { id: 'M25', surface: 'S-22 (nombres de claves dinamicas del chat en el informe)', file: 'apps/extension/src/lib/probe/probe-shape.ts', find: '    topLevelKeys: top.known,', replace: '    topLevelKeys: [...top.known, ...Object.keys(isRecord(detail) ? detail : {})],', tests: [T('unit/probe-shape.test.ts'), T('unit/probe-run.test.ts')] },
  { id: 'M26', surface: 'S-21 (la pagina muestra y exporta la respuesta cruda del contenido)', file: 'apps/extension/src/entrypoints/diagnostics/main.ts', find: 'setOutcome(sanitizeProbeOutcome(raw));', replace: 'setOutcome(raw as ProbeOutcome);', tests: [T('dom/diagnostics-probe.test.ts')] },
  { id: 'M27', surface: 'S-23 (el resultado de la sonda se persiste en storage)', file: 'apps/extension/src/entrypoints/diagnostics/main.ts', find: '    probeOutcome = o;\n', replace: '    probeOutcome = o;\n    void browser.storage.local.set({ lastProbe: o });\n', tests: [T('dom/diagnostics-probe.test.ts')] },
  // ---- 0.5-bis: grafo, niveles de claves y motivos de partial ----
  { id: 'M28', surface: '0.5-bis (la bifurcacion en la raiz deja de detectarse: primer prompt editado)', file: 'packages/adapters-source/claude-web/src/index.ts', find: '  if (rootIds.length > 1) {', replace: '  if (false && rootIds.length > 1) {', tests: ['packages/adapters-source/claude-web/test/claude-web.test.ts', T('unit/probe-shape.test.ts')] },
  { id: 'M29', surface: '0.5-bis (las claves conocidas sin modelar degradan el veredicto a partial)', file: 'apps/extension/src/lib/probe/probe-shape.ts', find: "if (unknownMessageKeyOccurrences > 0) partialReasons.push('unknown_message_keys');", replace: "if (unknownMessageKeyOccurrences > 0 || unmodeledKnownMessageKeys > 0) partialReasons.push('unknown_message_keys');", tests: [T('unit/probe-shape.test.ts'), T('dom/diagnostics-probe.test.ts')] },
  { id: 'M30', surface: 'S-22 (los NOMBRES de claves fuera de lista salen en el informe junto a su tipo)', file: 'apps/extension/src/lib/probe/probe-shape.ts', find: 'for (const types of otherMsgKeyTypes.values()) for (const t of types) inc(otherMessageKeyTypes, t);', replace: 'for (const [k, types] of otherMsgKeyTypes) for (const t of types) inc(otherMessageKeyTypes, `${k}:${t}`);', tests: [T('unit/probe-shape.test.ts'), T('unit/probe-public.test.ts')] },
  { id: 'M31', surface: '0.5-bis (un mensaje posterior a la hoja se cuenta como rama alternativa)', file: 'packages/adapters-source/claude-web/src/index.ts', find: 'if (hit === conversation.activeLeafId) out.afterLeaf += 1;', replace: 'if (false) out.afterLeaf += 1;', tests: ['packages/adapters-source/claude-web/test/claude-web.test.ts', T('unit/probe-shape.test.ts')] },
  { id: 'M32', surface: 'S-21 (la pagina deja pasar motivos de partial sin filtrar por lista cerrada)', file: 'apps/extension/src/lib/probe/probe-public.ts', find: "names(raw['partialReasons'], PARTIAL_REASONS) as ProbeShape['partialReasons']", replace: "(raw['partialReasons'] as ProbeShape['partialReasons'])", tests: [T('unit/probe-public.test.ts')] },
  { id: 'M33', surface: '0.5-bis (mensajes desconectados del grafo ya no degradan el veredicto)', file: 'apps/extension/src/lib/probe/probe-shape.ts', find: "if (offPath.detached > 0) partialReasons.push('detached_messages');", replace: '', tests: [T('unit/probe-shape.test.ts')] },
  // ---- Fase 2 basica: secretos, exportador, medicion 0.6 ----
  { id: "M34", surface: "Fase 2 (el exportador deja de redactar secretos por defecto)", file: "packages/export/src/index.ts", find: "const redactOn = options.redact !== false;", replace: "const redactOn = false;", tests: ["packages/export/test/export.test.ts"] },
  { id: "M35", surface: "Fase 2 (el manifiesto incluye el titulo del chat)", file: "packages/export/src/index.ts", find: "    formatVersion: EXPORT_FORMAT,\n    schemaVersion: SCHEMA_VERSION,\n    generatedAt", replace: "    formatVersion: EXPORT_FORMAT,\n    ...({ title: conv.title } as object),\n    schemaVersion: SCHEMA_VERSION,\n    generatedAt", tests: ["packages/export/test/export.test.ts"] },
  { id: "M36", surface: "Fase 2 (un mensaje fuera de la rama activa desaparece del historial)", file: "packages/export/src/index.ts", find: ".slice().sort(orderBySource);", replace: ".slice().sort(orderBySource).slice(1);", tests: ["packages/export/test/export.test.ts"] },
  { id: "M37", surface: "Fase 2 (la valla Markdown no crece con los ``` del mensaje)", file: "packages/export/src/index.ts", find: "'`'.repeat(Math.max(3, longest + 1))", replace: "'`'.repeat(3)", tests: ["packages/export/test/export.test.ts"] },
  { id: "M38", surface: "Fase 2 (la asignacion de palabra corriente se redacta: falsos positivos)", file: "packages/secrets/src/index.ts", find: "/[^a-z]/.test(v)", replace: "/./.test(v)", tests: ["packages/secrets/test/secrets.test.ts"] },
  { id: "M39", surface: "Fase 2 (la redaccion deja de ser idempotente con credenciales en URL)", file: "packages/secrets/src/index.ts", find: "(m[2] ?? '').startsWith('[REDACTED') || ", replace: "", tests: ["packages/secrets/test/secrets.test.ts"] },
  { id: "M40", surface: "0.6 (la herramienta de medicion imprime la ruta del directorio)", file: "tools/measure-sessions.mjs", find: "'medicion de sesiones (solo numeros; sin nombres ni rutas ni contenido)',", replace: "`medicion de ${process.argv[2]}`,", tests: ["tests/measure-sessions.test.ts"] },
];

const bak = (m) => join(root, `.mutation-${m.id}.bak`);
function restoreAll() {
  let n = 0;
  for (const m of MUTATIONS) if (existsSync(bak(m))) { writeFileSync(join(root, m.file), readFileSync(bak(m))); unlinkSync(bak(m)); n++; }
  return n;
}
if (process.argv.includes('--restore')) { console.log(`Restaurados ${restoreAll()} fichero(s).`); process.exit(0); }
if (MUTATIONS.some((m) => existsSync(bak(m)))) { console.error('Hay una mutacion sin restaurar. Ejecuta: node tools/mutation-6-2.mjs --restore'); process.exit(2); }

const onlyIdx = process.argv.indexOf('--only');
const only = onlyIdx >= 0 ? process.argv[onlyIdx + 1] : null;
const rows = [];
for (const m of MUTATIONS.filter((x) => !only || x.id === only)) {
  const path = join(root, m.file);
  const original = readFileSync(path);
  const text = original.toString('utf8');
  if (text.split(m.find).length !== 2) { rows.push({ m, verdict: 'ERROR: el texto a mutar no aparece exactamente una vez', failed: [] }); continue; }
  writeFileSync(bak(m), original);
  try {
    writeFileSync(path, text.replace(m.find, () => m.replace));
    const r = spawnSync(process.execPath, [join(root, 'node_modules/vitest/vitest.mjs'), 'run', ...m.tests], { cwd: root, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' } });
    const failed = [...new Set(`${r.stdout}\n${r.stderr}`.split('\n').filter((l) => /^\s*×/.test(l)).map((l) => l.replace(/\s+\d+ms$/, '').trim()))];
    rows.push({ m, verdict: r.status !== 0 && failed.length > 0 ? 'DETECTADA' : 'NO DETECTADA (el canario NO falla)', failed });
  } finally {
    writeFileSync(path, original);
    unlinkSync(bak(m));
  }
}
let bad = 0;
for (const { m, verdict, failed } of rows) {
  if (verdict !== 'DETECTADA') bad++;
  console.log(`${m.id}  ${verdict.padEnd(10)}  ${m.surface}\n      ${m.file}`);
  for (const f of failed.slice(0, 3)) console.log(`      -> ${f.slice(0, 150)}`);
}
console.log(`\n${rows.length - bad}/${rows.length} mutaciones detectadas. Ficheros restaurados.`);
process.exit(bad ? 1 : 0);
