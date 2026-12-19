import { useAuth } from 'react-oidc-context';

/**
 * Keycloak puts realm roles and the tenant attribute in the access token; the
 * ID token usually only carries the profile. The UI reads the access token so
 * role gating matches what the gateway enforces, and falls back to the profile
 * for providers that do include the claims there.
 */
export function decodeJwtPayload(token?: string): Record<string, unknown> {
  if (!token) return {};
  const part = token.split('.')[1];
  if (!part) return {};
  try {
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const json = decodeURIComponent(
      atob(padded)
        .split('')
        .map((char) => `%${char.charCodeAt(0).toString(16).padStart(2, '0')}`)
        .join(''),
    );
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function rolesFrom(claims: Record<string, unknown>): string[] {
  const realmAccess = claims.realm_access as { roles?: unknown } | undefined;
  if (!Array.isArray(realmAccess?.roles)) return [];
  return realmAccess.roles.filter((role): role is string => typeof role === 'string');
}

export interface PrincipalInfo {
  username: string;
  name: string;
  email: string;
  tenantId: string;
  roles: string[];
  isAuthenticated: boolean;
  isLoading: boolean;
  token?: string;
  auth: ReturnType<typeof useAuth>;
}

export function usePrincipal(): PrincipalInfo {
  const auth = useAuth();
  const profile = (auth.user?.profile ?? {}) as Record<string, unknown>;
  const claims = decodeJwtPayload(auth.user?.access_token);
  const roles = rolesFrom(claims).length > 0 ? rolesFrom(claims) : rolesFrom(profile);
  const pick = (key: string): string => {
    const value = claims[key] ?? profile[key];
    return typeof value === 'string' ? value : '';
  };
  const username = pick('preferred_username');
  // Keycloak composes "firstName lastName" with a space, which reads oddly for
  // CJK names ("张 老师"); join CJK-only parts without it.
  const name = (pick('name') || username || '用户')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .reduce((acc, part, index) => {
      if (index === 0) return part;
      const cjk = /[一-鿿]/.test(acc) && /[一-鿿]/.test(part);
      return acc + (cjk ? '' : ' ') + part;
    }, '');
  const email = pick('email');
  const tenantId = pick('tenant_id');

  return {
    username,
    name,
    email,
    tenantId,
    roles,
    isAuthenticated: auth.isAuthenticated,
    isLoading: auth.isLoading,
    token: auth.user?.access_token,
    auth,
  };
}

export function hasAnyRole(roles: string[], allowed: string[]): boolean {
  return allowed.some((role) => roles.includes(role));
}
