/** Protocolo de mensajes pagina/contenido <-> background. Sin datos de usuario. */
export type BackgroundKind = 'service_worker' | 'event_page' | 'unknown';

export type Request =
  | { type: 'ping' }
  | { type: 'sha256'; text: string }
  | { type: 'content-loaded'; origin: string; readyState: string }
  | { type: 'get-counters' };

export interface PingResponse {
  ok: true;
  kind: BackgroundKind;
  instanceId: string;
  startedAt: number;
  uptimeMs: number;
  bgStarts: number;
}
export interface Sha256Response { ok: true; sha256: string }
export interface CountersResponse { ok: true; contentLoads: number; lastContentOrigin: string | null }
export interface AckResponse { ok: true }
export interface ErrorResponse { ok: false; error: string }

export type ContentRequest = { type: 'ping-content' } | { type: 'probe-run' } | { type: 'chat-export' } | { type: 'project-export' };
/** Respuesta de `chat-export`: la conversacion completa viaja solo del script de contenido a la pagina de diagnostico (misma extension), sin guardarse. */
export type ChatExportResponse = { ok: true; detail: unknown } | { ok: false; category: string };
export interface ContentPingResponse { ok: true; origin: string; readyState: string; scriptVersion: string }

export const CONTENT_SCRIPT_VERSION = '0.3.11';
