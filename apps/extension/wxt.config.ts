import { defineConfig } from 'wxt';

/**
 * Tareas 0.4/0.5 - MV3. La sonda 0.5 no anade permisos ni cambia la CSP (fetch del mismo origen desde el script de contenido). Un solo codigo, un build por navegador:
 *   builds/chrome-mv3   (Chrome: background.service_worker)
 *   builds/firefox-mv3  (Firefox/Zen: background.scripts + browser_specific_settings.gecko)
 *
 * PERMISOS: solo los aprobados (docs/permisos.md). Cualquier permiso nuevo exige justificacion previa.
 * CSP: connect-src 'none' => la extension NO puede abrir conexiones (fetch/XHR/WebSocket) desde sus paginas.
 */
export default defineConfig({
  // Sin el polyfill de precarga de modulos de Vite: la extension no precarga nada y asi no aparece un `fetch` de runtime en los fragmentos compartidos.
  vite: () => ({ build: { modulePreload: { polyfill: false } } }),
  srcDir: 'src',
  outDir: 'builds',
  zip: {
    // ZIP para las tiendas. El de codigo fuente (lo pide Firefox AMO) incluye todo el monorepo para poder reproducir la compilacion.
    artifactTemplate: 'claude-handoff-{{version}}-{{browser}}.zip',
    sourcesTemplate: 'claude-handoff-{{version}}-sources.zip',
    sourcesRoot: '../..',
    excludeSources: ['**/builds/**', '**/.wxt/**', '**/node_modules/**', '**/.output/**', '**/*.zip', 'fixtures/real/**', 'RELEASE-MANIFEST.json'],
  },
  manifestVersion: 3,
  manifest: ({ browser }) => {
    const manifest: Record<string, unknown> = {
      name: 'Claude Handoff',
      description:
        'Exporta la conversacion o el proyecto de claude.ai abierto a un ZIP local para continuar en otra cuenta. No sube nada.',
      permissions: ['storage'],
      host_permissions: ['https://claude.ai/*'],
      action: {
        default_title: 'Claude Handoff',
        default_icon: { 16: 'icon/16.png', 32: 'icon/32.png', 48: 'icon/48.png', 128: 'icon/128.png' },
      },
      content_security_policy: {
        extension_pages: "script-src 'self'; object-src 'self'; connect-src 'none'",
      },
    };
    if (browser === 'firefox') {
      manifest['browser_specific_settings'] = {
        gecko: {
          id: 'claude-handoff-fbe774f5-7491-423a-baa4-ef25d687f844@extension',
          strict_min_version: '140.0',
          data_collection_permissions: { required: ['none'] },
        },
        // web-ext lint: data_collection_permissions exige Firefox para Android >= 142.
        gecko_android: { strict_min_version: '142.0' },
      };
    }
    return manifest;
  },
});
