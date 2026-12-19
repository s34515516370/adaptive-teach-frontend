import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useAuth } from 'react-oidc-context';
import { ApiClient } from './client';

const ApiContext = createContext<ApiClient | null>(null);

export function ApiProvider({ baseURL, children }: { baseURL: string; children: ReactNode }) {
  const auth = useAuth();
  const token = auth.user?.access_token;
  const client = useMemo(() => new ApiClient(baseURL, () => token), [baseURL, token]);
  return <ApiContext.Provider value={client}>{children}</ApiContext.Provider>;
}

export function useApi(): ApiClient {
  const client = useContext(ApiContext);
  if (!client) throw new Error('useApi must be used inside ApiProvider');
  return client;
}
