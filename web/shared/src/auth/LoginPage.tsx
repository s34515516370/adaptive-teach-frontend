import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from 'react-oidc-context';
import { Alert, Button, Card, Space, Typography } from 'antd';
import { BookOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { FullPageSpin } from './AuthGate';

export function LoginPage({
  title = 'edu-kb 知识库',
  subtitle = '企业级动态知识库 · 检索、问答与文档流水线',
}: {
  title?: string;
  subtitle?: string;
}) {
  const auth = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  useEffect(() => {
    if (auth.isAuthenticated) navigate(from, { replace: true });
  }, [auth.isAuthenticated, from, navigate]);

  if (auth.isLoading) return <FullPageSpin tip="正在检查登录状态..." />;

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <div className="login-logo">
            <BookOutlined />
          </div>
          <Typography.Title level={3} style={{ marginBottom: 4 }}>
            {title}
          </Typography.Title>
          <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
            {subtitle}
          </Typography.Paragraph>
        </div>

        <Card bordered={false} className="login-panel">
          <Space direction="vertical" size="large" style={{ width: '100%' }}>
            <div>
              <Typography.Title level={4} style={{ marginBottom: 4 }}>
                登录
              </Typography.Title>
              <Typography.Text type="secondary">
                使用统一身份认证（Keycloak OIDC）进入工作台。
              </Typography.Text>
            </div>

            {auth.error && (
              <Alert type="error" showIcon message="登录失败" description={auth.error.message} />
            )}

            <Button
              type="primary"
              size="large"
              block
              icon={<SafetyCertificateOutlined />}
              loading={auth.isLoading}
              onClick={() => auth.signinRedirect({ state: { returnTo: from } })}
            >
              使用 Keycloak 登录
            </Button>

            <div className="login-hint">
              <Typography.Text type="secondary">
                本地开发账号：admin / tenant-admin / teacher / student / auditor，密码 dev12345!
              </Typography.Text>
            </div>
          </Space>
        </Card>

        <Typography.Text type="secondary" className="login-footer">
          R1 · MinIO + Kafka + 检索链路
        </Typography.Text>
      </div>
    </div>
  );
}
