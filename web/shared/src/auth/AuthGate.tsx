import type { ReactNode } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from 'react-oidc-context';
import { Button, Result, Spin } from 'antd';
import { usePrincipal } from './principal';

export function FullPageSpin({ tip = '加载中...' }: { tip?: string }) {
  return (
    <div className="full-page-center">
      <Spin size="large" />
      <div className="full-page-tip">{tip}</div>
    </div>
  );
}

export function RequireAuth() {
  const auth = useAuth();
  const location = useLocation();

  if (auth.isLoading) return <FullPageSpin tip="正在验证登录状态..." />;
  if (auth.error) {
    return (
      <Result
        status="error"
        title="登录失败"
        subTitle={auth.error.message}
        extra={<Button onClick={() => auth.signinRedirect()}>重新登录</Button>}
      />
    );
  }
  if (!auth.isAuthenticated) {
    return <Navigate to="/login" state={{ from: `${location.pathname}${location.search}` }} replace />;
  }
  return <Outlet />;
}

export function RequireRole({
  roles,
  children,
  homePath = '/',
}: {
  roles: string[];
  children: ReactNode;
  homePath?: string;
}) {
  const { roles: userRoles } = usePrincipal();
  if (!roles.some((role) => userRoles.includes(role))) {
    return (
      <Result
        status="403"
        title="无权访问"
        subTitle="当前账号没有访问此页面的权限。"
        extra={
          <Link to={homePath}>
            <Button type="primary">返回工作台</Button>
          </Link>
        }
      />
    );
  }
  return <>{children}</>;
}
