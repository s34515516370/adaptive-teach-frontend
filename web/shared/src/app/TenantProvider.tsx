import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useMe } from '../api/hooks';
import type { Tenant } from '../types';

const EMPTY_TENANTS: Tenant[] = [];
const STORAGE_KEY = 'edu-kb.tenant';

interface TenantContextValue {
  tenantId: string;
  setTenantId: (id: string) => void;
  tenants: Tenant[];
  tenant?: Tenant;
  isPlatformAdmin: boolean;
  isLoading: boolean;
}

const TenantContext = createContext<TenantContextValue | null>(null);

export function TenantProvider({ children, allowAll = false }: { children: ReactNode; allowAll?: boolean }) {
  const me = useMe();
  const [tenantId, setTenantIdState] = useState<string>(() => localStorage.getItem(STORAGE_KEY) ?? '');
  const tenants = me.data?.tenants ?? EMPTY_TENANTS;
  const isPlatformAdmin = Boolean(me.data?.user.roles.includes('platform-admin'));

  useEffect(() => {
    if (!me.data) return;
    const ids = tenants.map((t) => t.id);
    const own = me.data.tenant.id;
    if (allowAll && isPlatformAdmin) {
      if (tenantId !== '' && !ids.includes(tenantId)) {
        setTenantIdState('');
      }
    } else if (!tenantId || !ids.includes(tenantId)) {
      setTenantIdState(own);
      localStorage.setItem(STORAGE_KEY, own);
    }
  }, [me.data, tenantId, allowAll, isPlatformAdmin, tenants]);

  const setTenantId = (id: string) => {
    setTenantIdState(id);
    if (id) localStorage.setItem(STORAGE_KEY, id);
    else localStorage.removeItem(STORAGE_KEY);
  };

  const tenant = tenants.find((t) => t.id === tenantId) ?? me.data?.tenant;
  const value = useMemo<TenantContextValue>(
    () => ({ tenantId, setTenantId, tenants, tenant, isPlatformAdmin, isLoading: me.isLoading }),
    [tenantId, tenants, tenant, isPlatformAdmin, me.isLoading],
  );

  return <TenantContext.Provider value={value}>{children}</TenantContext.Provider>;
}

export function useTenant(): TenantContextValue {
  const value = useContext(TenantContext);
  if (!value) throw new Error('useTenant must be used inside TenantProvider');
  return value;
}
