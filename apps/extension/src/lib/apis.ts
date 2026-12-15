export interface ApiEnv {
  showDirectoryPicker: boolean;
  webkitDirectory: boolean;
  cryptoSubtle: boolean;
  compressionStream: boolean;
  createObjectURL: boolean;
  clipboardWriteText: boolean;
  storageLocal: boolean;
  permissionsApi: boolean;
  sidePanel: boolean;
  sidebarAction: boolean;
  downloads: boolean;
  scripting: boolean;
  connectNative: boolean;
}

export interface ApiRow {
  id: keyof ApiEnv;
  label: string;
  present: boolean;
  /** 'permission' = su ausencia es esperada porque NO hemos pedido el permiso (decision de diseno). */
  gate: 'web-platform' | 'declared-permission' | 'permission-not-requested';
  note: string;
}

const ROWS: { id: keyof ApiEnv; label: string; gate: ApiRow['gate']; note: string }[] = [
  { id: 'showDirectoryPicker', label: 'showDirectoryPicker (File System Access)', gate: 'web-platform', note: 'Plataforma web. Distingue Chrome de Firefox/Zen.' },
  { id: 'webkitDirectory', label: '<input webkitdirectory>', gate: 'web-platform', note: 'Via de importacion manual del MVP.' },
  { id: 'cryptoSubtle', label: 'crypto.subtle (SHA-256)', gate: 'web-platform', note: 'Hashes de versiones.' },
  { id: 'compressionStream', label: 'CompressionStream', gate: 'web-platform', note: 'Informativo (el ZIP usa fflate).' },
  { id: 'createObjectURL', label: 'URL.createObjectURL', gate: 'web-platform', note: 'Descargas desde la pagina sin permiso downloads.' },
  { id: 'clipboardWriteText', label: 'navigator.clipboard.writeText', gate: 'web-platform', note: 'Copiar diagnostico.' },
  { id: 'storageLocal', label: 'storage.local', gate: 'declared-permission', note: "Permiso 'storage' aprobado: debe estar presente." },
  { id: 'permissionsApi', label: 'permissions (getAll/contains)', gate: 'web-platform', note: 'No requiere declarar permiso.' },
  { id: 'sidePanel', label: 'sidePanel (Chrome)', gate: 'permission-not-requested', note: 'Requiere permiso sidePanel: no solicitado en 0.4.' },
  { id: 'sidebarAction', label: 'sidebarAction (Firefox)', gate: 'permission-not-requested', note: 'Requiere clave sidebar_action en el manifiesto: no declarada en 0.4.' },
  { id: 'downloads', label: 'downloads', gate: 'permission-not-requested', note: 'No solicitado: se descarga con <a download>.' },
  { id: 'scripting', label: 'scripting', gate: 'permission-not-requested', note: 'No solicitado.' },
  { id: 'connectNative', label: 'runtime.connectNative', gate: 'permission-not-requested', note: 'Requiere nativeMessaging (fase 6): no solicitado.' },
];

export function buildApiTable(env: ApiEnv): ApiRow[] {
  return ROWS.map((r) => ({ ...r, present: env[r.id] }));
}

/** Filas cuya ausencia/presencia contradice lo esperado por diseno (p. ej. una API gated que aparece sin permiso). */
export function unexpectedApis(rows: ApiRow[]): ApiRow[] {
  return rows.filter(
    (r) =>
      (r.gate === 'permission-not-requested' && r.present) ||
      (r.gate === 'declared-permission' && !r.present),
  );
}
