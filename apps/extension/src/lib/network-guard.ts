/**
 * Comprobaciones de que la pagina NO puede ni intenta transmitir datos.
 * 1) La CSP del manifiesto (connect-src 'none') debe bloquear fetch. La sonda usa una URL data: => cero trafico de red
 *    haya o no bloqueo.
 * 2) Observa entradas de recursos hacia origenes distintos del propio.
 */
export interface CspProbeResult {
  blocked: boolean;
  violationEvents: number;
  detail: string;
}

export interface ProbeDeps {
  fetchFn: (url: string) => Promise<unknown>;
  /** Registra un listener de securitypolicyviolation y devuelve la funcion para quitarlo. */
  onViolation: (cb: () => void) => () => void;
}

export async function cspBlocksFetchProbe(deps: ProbeDeps): Promise<CspProbeResult> {
  let violations = 0;
  const off = deps.onViolation(() => {
    violations++;
  });
  try {
    await deps.fetchFn('data:text/plain,csp-probe');
    off();
    return { blocked: false, violationEvents: violations, detail: 'fetch(data:) se ejecuto: connect-src no se esta aplicando.' };
  } catch (e) {
    // Dejar un tick para que llegue el evento de violacion.
    await new Promise((r) => setTimeout(r, 50));
    off();
    return { blocked: true, violationEvents: violations, detail: `fetch(data:) rechazado (${(e as Error).name}).` };
  }
}

export function externalResourceOrigins(entries: { name: string }[], ownOrigin: string): string[] {
  const out = new Set<string>();
  for (const e of entries) {
    let u: URL;
    try {
      u = new URL(e.name);
    } catch {
      continue;
    }
    if (u.protocol === 'data:' || u.protocol === 'blob:') continue;
    // No usar u.origin: para esquemas no estandar (chrome-extension:, moz-extension:) algunos motores devuelven 'null'.
    const origin = `${u.protocol}//${u.host}`;
    if (origin === ownOrigin) continue;
    out.add(origin);
  }
  return [...out].sort();
}
