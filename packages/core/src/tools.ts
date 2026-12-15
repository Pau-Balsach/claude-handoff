import type { Evidence, Message, SourceRef, ToolEvent, Warning } from './schema';
import { evidence, warn } from './util';

/**
 * Empareja tool_use con tool_result por toolUseId, aunque esten en mensajes distintos.
 * Nada se descarta: huerfanos y duplicados generan aviso y se conservan.
 */
export function pairToolEvents(
  adapter: string,
  messages: Message[],
  warnings: Warning[],
): ToolEvent[] {
  type Use = { msg: Message; name: string; input: unknown; order: number };
  type Res = { msg: Message; content: unknown; isError: boolean | null };

  const uses = new Map<string, Use>();
  const results = new Map<string, Res>();
  let order = 0;

  const ordered = [...messages].sort((a, b) => a.sourceIndex - b.sourceIndex);
  for (const msg of ordered) {
    for (const block of msg.blocks) {
      if (block.type === 'tool_use') {
        if (uses.has(block.toolUseId)) {
          warnings.push(
            warn('duplicate_tool_use', `tool_use duplicado: ${block.toolUseId}`, 'warn', {
              adapter,
              recordId: msg.id,
            }),
          );
          continue;
        }
        uses.set(block.toolUseId, { msg, name: block.name, input: block.input, order: order++ });
      } else if (block.type === 'tool_result') {
        if (results.has(block.toolUseId)) {
          warnings.push(
            warn('duplicate_tool_result', `tool_result duplicado: ${block.toolUseId}`, 'warn', {
              adapter,
              recordId: msg.id,
            }),
          );
          continue;
        }
        results.set(block.toolUseId, { msg, content: block.content, isError: block.isError });
      }
    }
  }

  const events: ToolEvent[] = [];
  for (const [id, use] of [...uses.entries()].sort((a, b) => a[1].order - b[1].order)) {
    const res = results.get(id) ?? null;
    const src: SourceRef = { adapter, recordId: use.msg.id };
    const ev: Evidence = evidence(
      res ? 'confirmed' : 'inferred',
      res ? 'tool_use+tool_result paired by id' : 'tool_use without result',
      src,
      res ? undefined : 'Sin resultado: sesion interrumpida o resultado no exportado.',
    );
    events.push({
      id,
      name: use.name,
      input: use.input,
      callMessageId: use.msg.id,
      resultMessageId: res ? res.msg.id : null,
      result: res ? { content: res.content, isError: res.isError } : null,
      paired: res !== null,
      timestamp: use.msg.timestamp,
      onActivePath: use.msg.onActivePath,
      evidence: ev,
    });
    if (!res) {
      warnings.push(
        warn('tool_use_without_result', `Herramienta ${use.name} (${id}) sin resultado`, 'info', src),
      );
    }
  }

  for (const [id, res] of results) {
    if (uses.has(id)) continue;
    const src: SourceRef = { adapter, recordId: res.msg.id };
    warnings.push(warn('orphan_tool_result', `tool_result sin tool_use: ${id}`, 'warn', src));
    events.push({
      id,
      name: '(unknown)',
      input: null,
      callMessageId: null,
      resultMessageId: res.msg.id,
      result: { content: res.content, isError: res.isError },
      paired: false,
      timestamp: res.msg.timestamp,
      onActivePath: res.msg.onActivePath,
      evidence: evidence('inferred', 'orphan tool_result', src, 'La llamada no esta en la fuente.'),
    });
  }
  return events;
}
