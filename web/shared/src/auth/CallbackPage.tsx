import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from 'react-oidc-context';
import { Result } from 'antd';
import { FullPageSpin } from './AuthGate';

export function CallbackPage() {
  const auth = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!auth.isAuthenticated) return;
    const state = auth.user?.state as { returnTo?: string } | undefined;
    const to = state?.returnTo && state.returnTo.startsWith('/') ? state.returnTo : '/';
    navigate(to, { replace: true });
  }, [auth.isAuthenticated, auth.user, navigate]);

  if (auth.error) {
    return <Result status="error" title="登录回调失败" subTitle={auth.error.message} />;
  }
  return <FullPageSpin tip="正在完成登录..." />;
}
