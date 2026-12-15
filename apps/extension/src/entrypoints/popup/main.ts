import { browser } from 'wxt/browser';
import { exportChat, exportProject, findTab } from '../../lib/popup-actions';
import type { ActionResult, Kind } from '../../lib/popup-actions';

/**
 * Popup de la extension. Sin red propia; solo habla con el script de contenido de claude.ai y abre la pagina de diagnostico.
 * Unico dato que guarda: el interruptor "Enmascarar secretos" (storage.local, clave `popupRedact`).
 */
type Shape = { tag: 'path' | 'circle'; attrs: Record<string, string> };
const p = (d: string): Shape => ({ tag: 'path', attrs: { d } });
/** Iconos como datos (sin innerHTML): cada uno es una lista de formas SVG que se crean con createElementNS. */
const SVG: Record<'logo' | 'chat' | 'folder' | 'check' | 'menu', { size: number; shapes: Shape[] }> = {
  logo: { size: 18, shapes: [p('M7 8l-4 4 4 4'), p('M17 8l4 4-4 4'), p('M14 4l-4 16')] },
  chat: { size: 16, shapes: [p('M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z')] },
  folder: { size: 16, shapes: [p('M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z')] },
  check: { size: 16, shapes: [p('M9 11l3 3L22 4'), p('M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11')] },
  menu: {
    size: 16,
    shapes: [
      { tag: 'circle', attrs: { cx: '12', cy: '12', r: '3' } },
      p('M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z'),
    ],
  },
};

function svgEl(def: { size: number; shapes: Shape[] }): SVGSVGElement {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  for (const [k, v] of Object.entries({ width: String(def.size), height: String(def.size), viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) svg.setAttribute(k, v);
  for (const sh of def.shapes) {
    const n = document.createElementNS(NS, sh.tag);
    for (const [k, v] of Object.entries(sh.attrs)) n.setAttribute(k, v);
    svg.append(n);
  }
  return svg;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  n.append(...kids);
  return n;
}
const icon = (def: { size: number; shapes: Shape[] }): HTMLElement => el('span', { class: 'ico', 'aria-hidden': 'true' }, svgEl(def));

function download(name: string, bytes: Uint8Array): void {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/zip' }));
  const a = el('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

async function openPage(hash: string, reuse: boolean): Promise<void> {
  const base = browser.runtime.getURL('/diagnostics.html');
  try {
    if (reuse) {
      const existing = await browser.tabs.query({ url: `${base}*` });
      const id = existing[0]?.id;
      if (id !== undefined) {
        await browser.tabs.update(id, { active: true });
        window.close();
        return;
      }
    }
  } catch {
    /* sin acceso a la pestana: se abre una nueva */
  }
  await browser.tabs.create({ url: `${base}${hash}` });
  window.close();
}

async function main(): Promise<void> {
  const app = document.getElementById('app')!;
  const stored = await browser.storage.local.get('popupRedact');
  let redact = stored['popupRedact'] !== false;

  const status = el('div', { class: 'status', role: 'status' });
  const dot = el('span', { class: 'dot' });
  const statusText = el('span');
  status.append(dot, statusText);
  const result = el('div', { class: 'result', role: 'status', 'aria-live': 'polite' });

  const mk = (cls: string, svg: { size: number; shapes: Shape[] }, title: string, desc: string, onClick: () => void): HTMLButtonElement => {
    const b = el('button', { class: `act ${cls}`.trim(), type: 'button' });
    b.append(icon(svg), el('span', {}, el('span', { class: 't' }, title), el('span', { class: 'd' }, desc)));
    b.addEventListener('click', onClick);
    return b;
  };

  let busy = false;
  const buttons: HTMLButtonElement[] = [];
  const setBusy = (on: boolean): void => {
    busy = on;
    for (const b of buttons) b.disabled = on || b.dataset['needs'] === 'missing';
  };
  const show = (cls: string, ...kids: (Node | string)[]): void => {
    result.className = `result ${cls}`;
    result.replaceChildren(...kids);
  };

  const run = async (label: string, fn: () => Promise<ActionResult>): Promise<void> => {
    if (busy) return;
    setBusy(true);
    show('busy', el('span', { class: 'spin' }), `${label}… No cierres este panel hasta que termine.`);
    try {
      const r = await fn();
      if (r.ok) {
        download(r.zipName, r.zip);
        show('ok', `${r.summary}. El ZIP se ha guardado en tu carpeta de descargas: abre 1_ENTREGA_NUEVA_CUENTA/LEEME_PRIMERO.txt para ver qué subir a la cuenta nueva. Revísalo antes de compartirlo.`);
      } else show('bad', r.message);
    } catch {
      show('bad', 'Algo ha fallado de forma inesperada. No se generó ningún paquete.');
    } finally {
      setBusy(false);
    }
  };

  const bChat = mk('primary', SVG.chat, 'Extraer chat', 'Guarda la conversación abierta en un ZIP', () => void run('Extrayendo chat', () => exportChat({ redact })));
  const bProject = mk('', SVG.folder, 'Extraer proyecto', 'Instrucciones, archivos y todos sus chats', () => void run('Extrayendo proyecto (puede tardar)', () => exportProject({ redact })));
  const bTests = mk('', SVG.check, 'Ejecutar tests automáticos', 'Comprueba que la extensión funciona bien', () => void openPage('#auto', false));
  const bMenu = mk('', SVG.menu, 'Menú y configuración', 'Abre el panel completo en una pestaña', () => void openPage('', true));
  bChat.dataset['needs'] = 'missing';
  bProject.dataset['needs'] = 'missing';
  buttons.push(bChat, bProject, bTests, bMenu);

  const [chat, project] = await Promise.all([findTab('chat'), findTab('project')]);
  const has = (r: { ok: boolean }): string => (r.ok ? 'ok' : 'missing');
  bChat.dataset['needs'] = has(chat);
  bProject.dataset['needs'] = has(project);
  setBusy(false);
  const hint = (r: { ok: boolean; code?: string }, fallback: string): string => (r.ok ? '' : r.code?.startsWith('multiple') ? 'Hay varias pestañas: deja delante la que quieras.' : fallback);
  dot.classList.toggle('on', chat.ok || project.ok);
  statusText.textContent = chat.ok ? 'Chat de claude.ai detectado' : project.ok ? 'Proyecto de claude.ai detectado' : hint(chat, 'Abre un chat o un proyecto en claude.ai para poder extraerlo');
  bChat.title = chat.ok ? '' : 'Abre un chat de claude.ai (claude.ai/chat/…)';
  bProject.title = project.ok ? '' : 'Abre un proyecto de claude.ai (claude.ai/project/…)';

  const sw = el('input', { type: 'checkbox', id: 'redact', 'aria-label': 'Enmascarar secretos' });
  sw.checked = redact;
  sw.addEventListener('change', () => {
    redact = sw.checked;
    void browser.storage.local.set({ popupRedact: redact });
  });
  const setting = el('div', { class: 'setting' }, el('label', { class: 'l', for: 'redact' }, 'Enmascarar secretos', el('small', {}, 'Oculta claves y tokens en la copia (recomendado)')), el('span', { class: 'switch' }, sw, el('span', { class: 'track' })));

  const head = el('header', {});
  const logo = el('div', { class: 'logo', 'aria-hidden': 'true' });
  logo.append(svgEl(SVG.logo));
  head.append(logo, el('div', {}, el('h1', {}, 'Claude Handoff'), el('div', { class: 'sub' }, 'Continúa tu trabajo en otra cuenta')));

  app.append(head, status, el('div', { class: 'actions' }, bChat, bProject, bTests, bMenu), setting, result, el('footer', {}, 'Todo se procesa en tu navegador. No se envía nada a ningún sitio.'));
}

void main();
