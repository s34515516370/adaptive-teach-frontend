import { Button, Result } from 'antd';
import type { ApiRequestError } from '../api/client';

const FRIENDLY: Record<string, string> = {
  E_AUTH_FORBIDDEN: '没有权限执行此操作，请联系租户管理员。',
  E_AUTH_INVALID_TOKEN: '登录状态已失效，请重新登录。',
  E_AUTH_MISSING_TOKEN: '请先登录。',
};

export function ErrorState({
  error,
  onRetry,
  title = '加载失败',
}: {
  error: unknown;
  onRetry?: () => void;
  title?: string;
}) {
  const err = error as ApiRequestError | Error | undefined;
  const code = err && 'code' in err ? String(err.code) : '';
  const message = (code && FRIENDLY[code]) || (err && 'message' in err && err.message) || '请求失败，请稍后重试。';
  return (
    <Result
      status="error"
      title={title}
      subTitle={message}
      extra={onRetry ? <Button onClick={onRetry}>重试</Button> : undefined}
    />
  );
}
