import { createContext, useContext, type ReactNode } from 'react';
import type { RuntimeConfig } from '../types';

const RuntimeContext = createContext<RuntimeConfig | null>(null);

/** Exposes the gateway runtime config (OIDC endpoints, version, demo flag). */
export function RuntimeProvider({ config, children }: { config: RuntimeConfig; children: ReactNode }) {
  return <RuntimeContext.Provider value={config}>{children}</RuntimeContext.Provider>;
}

export function useRuntimeConfig(): RuntimeConfig {
  const config = useContext(RuntimeContext);
  if (!config) throw new Error('useRuntimeConfig must be used inside RuntimeProvider');
  return config;
}
