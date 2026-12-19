import { useEffect, useState, type ReactNode } from 'react';
import { AuthProvider } from 'react-oidc-context';
import { App as AntdApp, ConfigProvider, Result, Spin } from 'antd';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import zhCN from 'antd/locale/zh_CN';
import { ApiProvider } from '../api/ApiProvider';
import { RuntimeProvider } from './RuntimeProvider';
import { TenantProvider } from './TenantProvider';
import { ThemeModeProvider, useThemeMode } from './ThemeModeProvider';
import { buildTheme } from '../theme';
import type { RuntimeConfig } from '../types';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export function AppBootstrap({
  clientId,
  gatewayURL,
  children,
}: {
  clientId: string;
  gatewayURL: string;
  children: ReactNode;
}) {
  const [config, setConfig] = useState<RuntimeConfig | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const base = gatewayURL.replace(/\/$/, '');
    fetch(`${base}/v1/config`)
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return (await response.json()) as RuntimeConfig;
      })
      .then((value) => {
        if (!cancelled) setConfig(value);
      })
      .catch((reason) => {
        if (!cancelled) setError(String(reason));
      });
    return () => {
      cancelled = true;
    };
  }, [gatewayURL]);

  if (error) {
    return (
      <Result
        status="error"
        title="无法连接网关"
        subTitle={`请确认 gateway 已启动：${gatewayURL}（${error}）`}
      />
    );
  }
  if (!config) {
    return (
      <div className="full-page-center">
        <Spin size="large" />
        <div className="full-page-tip">正在加载运行时配置...</div>
      </div>
    );
  }

  return (
    <RuntimeProvider config={config}>
      <AuthProvider
        authority={config.oidc_issuer}
        client_id={clientId}
        redirect_uri={`${window.location.origin}/callback`}
        post_logout_redirect_uri={`${window.location.origin}/login`}
        scope={config.oidc_scope}
        response_type="code"
        automaticSilentRenew
        onSigninCallback={() => {
          window.history.replaceState({}, document.title, window.location.pathname);
        }}
      >
        <ApiProvider baseURL={gatewayURL}>
          <QueryClientProvider client={queryClient}>
            <ThemeModeProvider>
              <ThemedApp allowAll={clientId === 'admin-web'}>{children}</ThemedApp>
            </ThemeModeProvider>
          </QueryClientProvider>
        </ApiProvider>
      </AuthProvider>
    </RuntimeProvider>
  );
}

function ThemedApp({ allowAll, children }: { allowAll: boolean; children: ReactNode }) {
  const { mode } = useThemeMode();
  return (
    <ConfigProvider locale={zhCN} theme={buildTheme(mode)}>
      <AntdApp>
        <TenantProvider allowAll={allowAll}>{children}</TenantProvider>
      </AntdApp>
    </ConfigProvider>
  );
}
