import type { ApiRow } from './apis';
import type { CspProbeResult } from './network-guard';
import type { ProbeOutcome } from './probe/probe-types';
import type { ImportSummary, SyntheticComparison } from './summary';

export type TestStatus = 'not_run' | 'pass' | 'fail' | 'info' | 'n_a';

export interface TestResult {
  id: string;
  name: string;
  mode: 'auto' | 'manual' | 'mixed';
  status: TestStatus;
  detail: string;
  note?: string;
}

export const TEST_DEFS: { id: string; name: string; mode: TestResult['mode'] }[] = [
  { id: 'T01', name: 'Carga manual sin errores', mode: 'manual' },
  { id: 'T02', name: 'El boton abre la pagina de diagnostico', mode: 'manual' },
  { id: 'T03', name: 'Pagina <-> background y suspension/reactivacion', mode: 'mixed' },
  { id: 'T04', name: 'storage.local persiste (recarga y reinicio)', mode: 'mixed' },
  { id: 'T05', name: 'SHA-256 del nucleo en pagina y background', mode: 'auto' },
  { id: 'T06', name: 'Importacion de carpeta sintetica = resultado de las pruebas', mode: 'mixed' },
  { id: 'T07', name: 'Descarga de ZIP y JSON, hash coincide', mode: 'mixed' },
  { id: 'T08', name: 'Tabla de APIs disponibles', mode: 'auto' },
  { id: 'T09', name: 'Script de contenido responde en claude.ai', mode: 'mixed' },
  { id: 'T10', name: 'Cero peticiones de red del background (DevTools)', mode: 'manual' },
  { id: 'T11', name: 'La importacion no transmite archivos (CSP + recursos)', mode: 'mixed' },
  { id: 'P01', name: 'Permisos declarados = lista aprobada', mode: 'auto' },
];

export interface DiagnosticReport {
  schema: 'claude-handoff-diagnostics/1';
  generatedAt: string;
  extension: { name: string; version: string; manifestVersion: number; geckoId: string | null; backgroundDeclared: string; csp: string | null };
  environment: { userAgent: string; reportedBrowser: { name: string; version: string } | null; platform: string; backgroundKindObserved: string | null };
  permissions: unknown;
  apis: ApiRow[];
  tests: TestResult[];
  importSummary: ImportSummary | null;
  syntheticComparison: SyntheticComparison | null;
  network: { cspProbe: CspProbeResult | null; externalResourceOrigins: string[] };
  zipTest: { sha256: string; bytes: number } | null;
  /** Tarea 0.5: resultado de la sonda de claude.ai de ESTA sesion de la pagina (no se persiste). null si no se ejecuto. */
  probe: ProbeOutcome | null;
  notes: string[];
}
