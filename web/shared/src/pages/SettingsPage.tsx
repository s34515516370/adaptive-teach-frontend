import { Button, Card, Col, Descriptions, Row, Space, Switch, Tag, Typography } from 'antd';
import { useAuth } from 'react-oidc-context';
import { PageHeader } from '../components/PageHeader';
import { usePrincipal } from '../auth/principal';
import { useTenant } from '../app/TenantProvider';
import { useMe } from '../api/hooks';
import { useThemeMode } from '../app/ThemeModeProvider';
import { formatDate, roleLabel } from '../utils';

export function SettingsPage({ adminURL, kbURL }: { adminURL?: string; kbURL?: string }) {
  const { name, username, email, roles } = usePrincipal();
  const { tenant, isPlatformAdmin } = useTenant();
  const me = useMe();
  const { mode, toggle } = useThemeMode();
  const auth = useAuth();
  const user = me.data?.user;
  const canAdmin =
    isPlatformAdmin || roles.includes('tenant-admin') || roles.includes('content-admin') || roles.includes('auditor');

  return (
    <div>
      <PageHeader title="设置" subtitle="个人资料、租户信息与界面偏好" />

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="个人资料" bordered={false}>
            <Descriptions column={1} size="small">
              <Descriptions.Item label="姓名">{name}</Descriptions.Item>
              <Descriptions.Item label="用户名">{username || '-'}</Descriptions.Item>
              <Descriptions.Item label="邮箱">{email || '-'}</Descriptions.Item>
              <Descriptions.Item label="角色">
                <Space wrap>
                  {roles.length > 0 ? roles.map((role) => <Tag key={role}>{roleLabel(role)}</Tag>) : '-'}
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label="账号状态">{user?.status ?? 'active'}</Descriptions.Item>
              <Descriptions.Item label="最近登录">{formatDate(user?.last_login_at)}</Descriptions.Item>
            </Descriptions>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title="当前租户" bordered={false}>
            <Descriptions column={1} size="small">
              <Descriptions.Item label="租户名称">{tenant?.name ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="租户 ID">{tenant?.id ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="套餐">
                <Tag color="blue">{tenant?.plan ?? '-'}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="状态">{tenant?.status ?? '-'}</Descriptions.Item>
              <Descriptions.Item label="创建时间">{formatDate(tenant?.created_at)}</Descriptions.Item>
            </Descriptions>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title="界面偏好" bordered={false}>
            <Space direction="vertical" size="middle" style={{ width: '100%' }}>
              <div className="settings-row">
                <div>
                  <Typography.Text strong>深色模式</Typography.Text>
                  <div>
                    <Typography.Text type="secondary">仅影响当前浏览器，不写入租户配置。</Typography.Text>
                  </div>
                </div>
                <Switch checked={mode === 'dark'} onChange={toggle} />
              </div>
              <Typography.Text type="secondary">
                前端为静态 SPA，按路由懒加载，列表使用服务端分页；问答仅使用 SSE 流式响应。
              </Typography.Text>
            </Space>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title="关于" bordered={false}>
            <Space direction="vertical" size="middle" style={{ width: '100%' }}>
              <div>
                <Space>
                  <Typography.Text strong>edu-kb</Typography.Text>
                  <Tag color="green">catalog + MinIO</Tag>
                  <Tag>R1</Tag>
                </Space>
                <div>
                  <Typography.Text type="secondary">
                    企业级动态知识库 · 检索、问答与文档流水线
                  </Typography.Text>
                </div>
              </div>
              <Space wrap>
                {adminURL && canAdmin ? (
                  <Button href={adminURL} target="_blank" rel="noreferrer">
                    打开管理后台
                  </Button>
                ) : null}
                {kbURL ? (
                  <Button href={kbURL} target="_blank" rel="noreferrer">
                    打开知识库
                  </Button>
                ) : null}
                <Button danger onClick={() => void auth.signoutRedirect()}>
                  退出登录
                </Button>
              </Space>
            </Space>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
