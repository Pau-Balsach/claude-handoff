import type { ManifestLike } from './env';

export interface PermissionSets {
  permissions: string[];
  origins: string[];
}

/** Lista APROBADA (decision del usuario, 2026-12-06). Cualquier otra requiere justificacion previa y aprobacion. */
export const APPROVED: PermissionSets = {
  permissions: ['storage'],
  origins: ['https://claude.ai/*'],
};

export function declaredPermissions(m: ManifestLike): PermissionSets & { optional: PermissionSets; contentScriptMatches: string[] } {
  return {
    permissions: [...(m.permissions ?? [])].sort(),
    origins: [...(m.host_permissions ?? [])].sort(),
    optional: {
      permissions: [...(m.optional_permissions ?? [])].sort(),
      origins: [...(m.optional_host_permissions ?? [])].sort(),
    },
    contentScriptMatches: [...new Set((m.content_scripts ?? []).flatMap((c) => c.matches ?? []))].sort(),
  };
}

export interface PermissionDiff {
  declaredNotGranted: PermissionSets;
  grantedNotDeclared: PermissionSets;
}

const minus = (a: string[], b: string[]): string[] => a.filter((x) => !b.includes(x));

export function diffPermissions(declared: PermissionSets, granted: PermissionSets): PermissionDiff {
  return {
    declaredNotGranted: {
      permissions: minus(declared.permissions, granted.permissions),
      origins: minus(declared.origins, granted.origins),
    },
    grantedNotDeclared: {
      permissions: minus(granted.permissions, declared.permissions),
      origins: minus(granted.origins, declared.origins),
    },
  };
}

/** Todo lo declarado (obligatorio u opcional, y coincidencias de scripts de contenido) que NO esta en la lista aprobada. */
export function unapprovedPermissions(m: ManifestLike): string[] {
  const d = declaredPermissions(m);
  const out: string[] = [];
  for (const p of [...d.permissions, ...d.optional.permissions]) if (!APPROVED.permissions.includes(p)) out.push(`permiso:${p}`);
  for (const o of [...d.origins, ...d.optional.origins, ...d.contentScriptMatches]) if (!APPROVED.origins.includes(o)) out.push(`origen:${o}`);
  return out;
}
