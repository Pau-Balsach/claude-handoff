// Genera los fixtures SINTETICOS de forma determinista. No contiene datos reales.
// Las estructuras reproducen lo DOCUMENTADO por fuentes publicas (ver fixtures/synthetic/README.md).
// Un fixture sintetico prueba el parser; NO demuestra que la extraccion real funcione.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'synthetic');
const NIL = '00000000-0000-4000-8000-000000000000';
const u = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const w = (rel, content) => {
  const p = join(root, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, content, 'utf8');
};
const json = (o) => JSON.stringify(o, null, 2) + '\n';
const jsonl = (arr) => arr.map((o) => (typeof o === 'string' ? o : JSON.stringify(o))).join('\n') + '\n';
const T = (n) => `2026-01-01T10:${String(n).padStart(2, '0')}:00.000Z`;

// ---------- claude-web ----------
const msg = (n, parent, sender, content, extra = {}) => ({
  uuid: u(n),
  parent_message_uuid: parent === null ? NIL : u(parent),
  sender,
  created_at: T(n),
  text: content.filter((b) => b.type === 'text').map((b) => b.text).join('\n'),
  content,
  files: [],
  files_v2: [],
  attachments: [],
  ...extra,
});
const text = (t) => ({ type: 'text', text: t });

// Orden de servidor intercalado a proposito: el chat es un arbol, no una lista.
const branching = {
  uuid: u(9001),
  name: 'SYNTHETIC branching chat',
  created_at: T(0),
  updated_at: T(20),
  model: 'synthetic-model',
  current_leaf_message_uuid: u(5),
  future_top_level_field: { kept: 'unmodeled fields must survive in rawEnvelope' },
  chat_messages: [
    msg(1, null, 'human', [text('Create a parser.')], { files_v2: [{ file_uuid: u(7001), file_name: 'spec.pdf', file_kind: 'document' }] }),
    msg(2, 1, 'assistant', [text('First draft answer (later regenerated).')]),
    msg(6, 2, 'human', [text('Alternative follow-up on the discarded answer.')]),
    msg(7, 6, 'assistant', [text('Answer on the dead branch.')]),
    msg(3, 1, 'assistant', [
      { type: 'thinking', thinking: 'Plan the parser.' },
      text('Regenerated answer.'),
      { type: 'tool_use', id: 'toolu_b1', name: 'bash_tool', input: { command: 'echo hello' } },
      { type: 'tool_result', tool_use_id: 'toolu_b1', content: 'hello\n', is_error: false },
      text('Ran a command.'),
    ]),
    msg(4, 3, 'human', [text('Thanks, now add tests.')]),
    msg(5, 4, 'assistant', [text('Done.'), { type: 'future_block', foo: 1 }]),
  ],
};
w('claude-web/chat-branching.json', json(branching));

const art = (n, parent, sender, content) => msg(n, parent, sender, content);
const artifacts = {
  uuid: u(9002),
  name: 'SYNTHETIC chat with files and failures',
  created_at: T(0),
  updated_at: T(30),
  model: 'synthetic-model',
  current_leaf_message_uuid: u(12),
  chat_messages: [
    art(10, null, 'human', [text('Write a report and a script.')]),
    art(11, 10, 'assistant', [
      { type: 'tool_use', id: 'toolu_a1', name: 'create_file', input: { path: '/mnt/user-data/outputs/report.md', file_text: '# Report\n\nDraft one.\n' } },
      { type: 'tool_result', tool_use_id: 'toolu_a1', content: 'File created', is_error: false },
      { type: 'tool_use', id: 'toolu_a2', name: 'str_replace', input: { path: '/mnt/user-data/outputs/report.md', old_str: 'Draft one.', new_str: 'Final text.' } },
      { type: 'tool_result', tool_use_id: 'toolu_a2', content: 'OK', is_error: false },
      { type: 'tool_use', id: 'toolu_a3', name: 'str_replace', input: { path: '/mnt/user-data/outputs/report.md', old_str: 'does not exist', new_str: 'x' } },
      { type: 'tool_result', tool_use_id: 'toolu_a3', content: 'String not found', is_error: true },
      { type: 'tool_use', id: 'toolu_a4', name: 'bash_tool', input: { command: "cat > /home/claude/script.py << 'EOF'\nprint('hi')\nEOF" } },
      { type: 'tool_result', tool_use_id: 'toolu_a4', content: '', is_error: false },
      { type: 'tool_use', id: 'toolu_a5', name: 'bash_tool', input: { command: 'rm /home/claude/tmp.txt' } },
      { type: 'tool_result', tool_use_id: 'toolu_a5', content: '', is_error: false },
      { type: 'tool_use', id: 'toolu_a6', name: 'create_file', input: { path: '/mnt/user-data/outputs/partial.html', file_text: '<html><body>' } },
      // Sin tool_result: sesion interrumpida.
    ]),
    art(12, 11, 'human', [text('Continue please.')]),
  ],
};
w('claude-web/chat-files.json', json(artifacts));

// Grafo roto: ciclo A <-> B y hoja en el ciclo.
w('claude-web/chat-broken-graph.json', json({
  uuid: u(9003),
  name: 'SYNTHETIC broken graph',
  current_leaf_message_uuid: u(21),
  chat_messages: [
    { uuid: u(21), parent_message_uuid: u(22), sender: 'human', created_at: T(1), content: [text('A')], files: [], files_v2: [], attachments: [] },
    { uuid: u(22), parent_message_uuid: u(21), sender: 'assistant', created_at: T(2), content: [text('B')], files: [], files_v2: [], attachments: [] },
  ],
}));

// 0.5-bis: casos de GRAFO observados/previstos con la sonda real (solo estructura; textos genericos).
// Primer prompt editado: DOS raices (ambas con padre nil). Ruta activa de 4, 2 mensajes en la rama alternativa.
const extraKeys = (n) => ({ index: n, updated_at: T(n), truncated: false, stop_reason: 'stop_sequence', sync_sources: [], input_mode: 'text' });
w('claude-web/chat-root-edit.json', json({
  uuid: u(9004),
  name: 'SYNTHETIC root edit chat',
  created_at: T(0),
  updated_at: T(10),
  model: 'synthetic-model',
  current_leaf_message_uuid: u(36),
  chat_messages: [
    msg(31, null, 'human', [text('First wording of the first prompt (later edited).')], extraKeys(0)),
    msg(32, 31, 'assistant', [text('Answer to the first wording.')], extraKeys(1)),
    msg(33, null, 'human', [text('Edited wording of the first prompt.')], extraKeys(2)),
    msg(34, 33, 'assistant', [text('Answer to the edited wording.')], extraKeys(3)),
    msg(35, 34, 'human', [text('Follow-up.')], { ...extraKeys(4), attachments: [{ file_name: 'note.txt', file_size: 5 }] }),
    msg(36, 35, 'assistant', [text('Reply to the follow-up.')], extraKeys(5)),
  ],
}));
// Hoja actual ANTERIOR al final de la fuente: los dos ultimos mensajes cuelgan de la hoja (no son una bifurcacion).
w('claude-web/chat-after-leaf.json', json({
  uuid: u(9005),
  name: 'SYNTHETIC after-leaf chat',
  current_leaf_message_uuid: u(42),
  chat_messages: [
    msg(41, null, 'human', [text('Question.')]),
    msg(42, 41, 'assistant', [text('Answer.')]),
    msg(43, 42, 'human', [text('Later turn after the current leaf.')]),
    msg(44, 43, 'assistant', [text('Later reply after the current leaf.')]),
  ],
}));
// Mensaje cuyo padre no existe en la respuesta: grafo incompleto (no es bifurcacion ni posterior a la hoja).
w('claude-web/chat-detached.json', json({
  uuid: u(9006),
  name: 'SYNTHETIC detached chat',
  current_leaf_message_uuid: u(52),
  chat_messages: [
    msg(51, null, 'human', [text('Question.')]),
    msg(52, 51, 'assistant', [text('Answer.')]),
    msg(53, 999, 'human', [text('Parent is not in the response.')]),
  ],
}));

// ---------- claude-code ----------
const WIN = 'C:\\Users\\demo\\proj';
const env = (type, id, parent, n, message, extra = {}) => ({
  type,
  uuid: u(id),
  parentUuid: parent === null ? null : u(parent),
  sessionId: 'sess-synthetic-1',
  timestamp: T(n),
  cwd: WIN,
  gitBranch: 'main',
  version: '0.0.0-synthetic',
  isSidechain: false,
  message,
  ...extra,
});
const tu = (id, name, input) => ({ type: 'tool_use', id, name, input });
const tr = (id, content, isError = false) => ({ type: 'tool_result', tool_use_id: id, content, is_error: isError });
const A = (content, model = 'synthetic-model') => ({ role: 'assistant', model, content });
const U = (content) => ({ role: 'user', content });

w('claude-code/session-basic.jsonl', jsonl([
  { type: 'summary', summary: 'Synthetic basic session', leafUuid: u(106) },
  env('user', 101, null, 1, U('Please read the readme.')),
  env('assistant', 102, 101, 2, A([{ type: 'thinking', thinking: 'I should read it.', signature: 'sig' }, { type: 'text', text: 'Reading.' }, tu('toolu_c1', 'Read', { file_path: 'README.md' })])),
  env('user', 103, 102, 3, U([tr('toolu_c1', '1\t# Readme')])),
  { type: 'file-history-snapshot', messageId: u(103), snapshot: { trackedFileBackups: {} }, isSnapshotUpdate: false },
  { type: 'attachment', note: 'bookkeeping synthetic' },
  { type: 'pr-link', url: 'https://example.invalid/pr/1' },
  { type: 'totally-new-future-type', payload: { a: 1 } },
  '{"type":"assistant","uuid":',
  env('assistant', 104, 103, 4, A([{ type: 'text', text: 'Original answer.' }])),
  // Rebobinado: segundo hijo del mismo padre (rama alternativa).
  env('assistant', 105, 103, 5, A([{ type: 'text', text: 'Answer after rewind.' }])),
  env('user', 106, 105, 6, U('Thanks.')),
  env('assistant', 107, 106, 7, A([{ type: 'text', text: 'Subagent noise' }]), { isSidechain: true }),
]));

w('claude-code/session-edits.jsonl', jsonl([
  env('user', 201, null, 1, U('Create and edit files.')),
  env('assistant', 202, 201, 2, A([tu('t1', 'Write', { file_path: 'C:\\Users\\demo\\proj\\src\\app.txt', content: 'alpha\nbeta\ngamma\n' })])),
  env('user', 203, 202, 3, U([tr('t1', 'File created')])),
  env('assistant', 204, 203, 4, A([tu('t2', 'Edit', { file_path: 'c:/users/demo/proj/src/app.txt', old_string: 'beta', new_string: 'BETA' })])),
  env('user', 205, 204, 5, U([tr('t2', 'Edited')])),
  env('assistant', 206, 205, 6, A([tu('t3', 'Edit', { file_path: 'C:\\Users\\demo\\proj\\src\\app.txt', old_string: 'zzz', new_string: 'x' })])),
  env('user', 207, 206, 7, U([tr('t3', 'String to replace not found', true)])),
  // Discrepancia deliberada: la herramienta dice OK pero 'a' aparece varias veces y no hay replace_all.
  env('assistant', 208, 207, 8, A([tu('t4', 'Edit', { file_path: 'C:\\Users\\demo\\proj\\src\\app.txt', old_string: 'a', new_string: 'A' })])),
  env('user', 209, 208, 9, U([tr('t4', 'Edited')])),
  env('assistant', 210, 209, 10, A([tu('t5', 'Edit', { file_path: 'C:\\Users\\demo\\proj\\src\\app.txt', old_string: 'alpha', new_string: 'ALPHA' })])),
  env('user', 211, 210, 11, U([tr('t5', 'Edited')])),
  env('assistant', 212, 211, 12, A([tu('t6', 'Write', { file_path: 'C:\\Users\\demo\\proj\\src\\app.txt', content: 'restart\n' })])),
  env('user', 213, 212, 13, U([tr('t6', 'File written')])),
  env('assistant', 214, 213, 14, A([tu('t7', 'Edit', { file_path: 'src/other.txt', old_string: 'x', new_string: 'y' })])),
  env('user', 215, 214, 15, U([tr('t7', 'Edited')])),
  env('assistant', 216, 215, 16, A([tu('t8', 'Bash', { command: "cat > notes.md <<'EOF'\n# Notes\nline $HOME\nEOF" })])),
  env('user', 217, 216, 17, U([tr('t8', '')])),
  env('assistant', 218, 217, 18, A([tu('t9', 'Bash', { command: 'cat <<EOF > script.sh\necho $HOME\nEOF' })])),
  env('user', 219, 218, 19, U([tr('t9', '')])),
  env('assistant', 220, 219, 20, A([tu('t10', 'Bash', { command: "cat >> notes.md <<'EOF'\nappended\nEOF" })])),
  env('user', 221, 220, 21, U([tr('t10', '')])),
  env('assistant', 222, 221, 22, A([tu('t11', 'Bash', { command: 'rm notes.md && mv a.txt b.txt' })])),
  env('user', 223, 222, 23, U([tr('t11', '')])),
  env('assistant', 224, 223, 24, A([tu('t12', 'Bash', { command: 'echo hi > out.txt 2>&1' })])),
  env('user', 225, 224, 25, U([tr('t12', '')])),
  env('assistant', 226, 225, 26, A([tu('t14', 'MultiEdit', { file_path: 'C:\\Users\\demo\\proj\\src\\app.txt', edits: [{ old_string: 'restart', new_string: 're' }, { old_string: 're', new_string: 'RE' }] })])),
  env('user', 227, 226, 27, U([tr('t14', 'Edited')])),
  // Interrumpido: heredoc sin terminar y sin resultado.
  env('assistant', 228, 227, 28, A([tu('t13', 'Bash', { command: "cat > interrupted.md <<'EOF'\npartial" })])),
]));

// ---------- claude-cowork (arbol de carpetas) ----------
const cw = 'claude-cowork/tree/local-agent-mode-sessions/org-synthetic/acct-synthetic';
w(`${cw}/local_s1.json`, json({ sessionId: 'local_s1', title: 'SYNTHETIC Cowork session', model: 'synthetic-model', cwd: '/sessions/demo', createdAt: T(0), cliSessionId: 'cli-1', hostLoopMode: true, futureField: { kept: true } }));
w(`${cw}/local_s1/.audit-key`, 'SYNTHETIC-PLACEHOLDER-NOT-A-KEY\n');
w(`${cw}/local_s1/.claude/.claude.json`, '{}\n');
w(`${cw}/local_s1/audit.jsonl`, jsonl([
  { type: 'system', subtype: 'init', session_id: 'cli-1' },
  { type: 'user', message: { role: 'user', content: 'Make a report.' } },
  { type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text: 'Writing.' }] } },
  { type: 'user', message: { role: 'user', content: 'Message present only in audit.jsonl' } },
  { type: 'result', subtype: 'success' },
]));
const cenv = (type, id, parent, n, message) => ({ type, uuid: u(id), parentUuid: parent === null ? null : u(parent), sessionId: 'cli-1', timestamp: T(n), cwd: '/sessions/demo/outputs', version: '0.0.0-synthetic', isSidechain: false, message });
w(`${cw}/local_s1/.claude/projects/-sessions-demo-outputs/cli-1.jsonl`, jsonl([
  cenv('user', 301, null, 1, U('Make a report.')),
  cenv('assistant', 302, 301, 2, A([tu('toolu_w1', 'Write', { file_path: '/sessions/demo/outputs/report.md', content: '# Cowork report\n' })])),
  cenv('user', 303, 302, 3, U([tr('toolu_w1', 'ok')])),
]));
w(`${cw}/local_s1/.claude/projects/-sessions-demo-outputs/cli-1/subagents/sub-1.jsonl`, jsonl([{ type: 'user', note: 'subagent not read in 0-A' }]));
w(`${cw}/local_s1/outputs/report.md`, '# Cowork report\n');
w(`${cw}/local_s1/uploads/data.csv`, 'a,b\n1,2\n');
w(`claude-cowork/tree/stray/notes.txt`, 'file outside any session\n');

console.log('Fixtures sinteticos generados en fixtures/synthetic (ruta relativa al repositorio).'); // 6.2: sin ruta absoluta
