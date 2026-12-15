// Soporte comun de las pruebas de la sonda 0.5 (no es un test).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
export const loadFixture = (name: string): Record<string, unknown> =>
  JSON.parse(readFileSync(join(here, '..', '..', '..', '..', 'fixtures', 'synthetic', 'claude-web', `${name}.json`), 'utf8')) as Record<string, unknown>;

export const ORG = '11111111-2222-4333-8444-555555555555';
export const CONV = '99999999-8888-4777-8666-555555555555';
export const CANARY = 'CANARY7f3a';
export const ORIGIN = 'https://claude.ai';

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

/** Aplana TODAS las claves y valores de un objeto (para comprobar listas cerradas). */
export function walk(v: unknown, keys: string[] = [], strings: string[] = []): { keys: string[]; strings: string[] } {
  if (Array.isArray(v)) for (const x of v) walk(x, keys, strings);
  else if (v !== null && typeof v === 'object') for (const [k, x] of Object.entries(v)) { keys.push(k); walk(x, keys, strings); }
  else if (typeof v === 'string') strings.push(v);
  return { keys, strings };
}

/** Detalle sintetico con canarios en todos los sitios por los que podria colarse contenido. */
export function canaryDetail(): Record<string, unknown> {
  const text = `${CANARY} texto privado`;
  return {
    uuid: '00000000-0000-4000-8000-00000000c001',
    name: `Titulo ${CANARY}`,
    summary: text,
    model: `modelo-${CANARY}`,
    current_leaf_message_uuid: '00000000-0000-4000-8000-00000000c012',
    [`clave_${CANARY}`]: text, // clave de nivel superior dinamica
    chat_messages: [
      { uuid: '00000000-0000-4000-8000-00000000c010', parent_message_uuid: '00000000-0000-4000-8000-000000000000', sender: 'human', text, content: [{ type: 'text', text }], files: [{ file_name: `${CANARY}.pdf`, file_uuid: 'f1' }], [`msg_${CANARY}`]: 1 },
      { uuid: '00000000-0000-4000-8000-00000000c011', parent_message_uuid: '00000000-0000-4000-8000-00000000c010', sender: `rol_${CANARY}`, content: [{ type: `tipo_${CANARY}`, text }, { type: 'tool_use', id: 't1', name: `Tool ${CANARY}`, input: { path: `/home/${CANARY}/x` } }, { type: 'tool_result', tool_use_id: 't1', content: text, is_error: true }] },
      { uuid: '00000000-0000-4000-8000-00000000c012', parent_message_uuid: '00000000-0000-4000-8000-00000000c011', sender: 'assistant', content: [{ type: 'text', text }] },
    ],
  };
}
