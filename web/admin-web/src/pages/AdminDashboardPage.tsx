import { Alert, Button, Card, Col, List, Row, Space, Tag } from 'antd';
import {
  AuditOutlined,
  CloudServerOutlined,
  DatabaseOutlined,
  FileTextOutlined,
  ReloadOutlined,
  ScheduleOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import {
  DataSourceBadge,
  ErrorState,
  PageHeader,
  RelativeTime,
  SectionCard,
  StatCard,
  StatusTag,
  UsageBars,
  formatBytes,
  formatNumber,
  useRuntimeConfig,
  useStats,
  useTenant,
} from '@edu-kb/shared';

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const runtime = useRuntimeConfig();
  const { tenantId, tenant, isPlatformAdmin } = useTenant();
  const statsQuery = useStats(tenantId);

  const header = (
    <PageHeader
      title="管理概览"
      subtitle={`${isPlatformAdmin && !tenantId ? '全部租户' : tenant?.name ?? '当前租户'} · 平台运行状态`}
      extra={
        <Space wrap>
          <Button icon={<ReloadOutlined />} onClick={() => void statsQuery.refetch()}>
            刷新
          </Button>
          <Button type="primary" icon={<TeamOutlined />} onClick={() => navigate('/users')}>
            用户管理
          </Button>
        </Space>
      }
    />
  );

  if (statsQuery.isLoading) {
    return (
      <div>
        {header}
        <Row gutter={[16, 16]}>
          {[1, 2, 3, 4].map((key) => (
            <Col xs={24} sm={12} xl={6} key={key}>
              <Card loading bordered={false} />
            </Col>
          ))}
        </Row>
      </div>
    );
  }

  if (statsQuery.error || !statsQuery.data) {
    return (
      <div>
        {header}
        <ErrorState error={statsQuery.error} onRetry={() => void statsQuery.refetch()} />
      </div>
    );
  }

  const stats = statsQuery.data;

  return (
    <div>
      {header}
      <Alert
        className="mock-banner"
        type={runtime.mock ? 'warning' : 'success'}
        showIcon
        icon={<DataSourceBadge mock={runtime.mock} withHint={false} />}
        message={runtime.mock ? '当前为演示数据' : '当前为实时数据'}
        description={
          runtime.mock
            ? 'catalog 未配置且网关以 DEMO_MODE=1 运行；租户、用户、配额等列表来自进程内种子数据。'
            : '租户、用户、模型、配额、审计与任务均来自 catalog 实时接口。'
        }
      />

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} xl={6}>
          <StatCard title="文档" value={formatNumber(stats.documents)} hint={`${formatNumber(stats.chunks)} chunks`} icon={<FileTextOutlined />} tone="blue" />
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <StatCard title="存储" value={formatBytes(stats.storage_bytes)} hint="当前租户" icon={<DatabaseOutlined />} tone="purple" />
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <StatCard title="运行任务" value={formatNumber(stats.tasks_running)} hint={`${stats.tasks_failed} 个失败`} icon={<ScheduleOutlined />} tone={stats.tasks_failed > 0 ? 'orange' : 'green'} />
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <StatCard title="本月 tokens" value={formatNumber(stats.token_month)} hint="配额用量" icon={<CloudServerOutlined />} tone="green" />
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={15}>
          <SectionCard title="近 7 天模型调用" extra={<Tag color="blue">R1</Tag>}>
            <UsageBars data={stats.usage} />
          </SectionCard>
        </Col>
        <Col xs={24} lg={9}>
          <SectionCard title="管理入口">
            <Space direction="vertical" size="middle" style={{ width: '100%' }}>
              <Button block icon={<TeamOutlined />} onClick={() => navigate('/users')}>
                用户与角色
              </Button>
              <Button block icon={<CloudServerOutlined />} onClick={() => navigate('/models')}>
                模型与槽位
              </Button>
              <Button block icon={<AuditOutlined />} onClick={() => navigate('/audit')}>
                审计日志
              </Button>
              <Button block icon={<ScheduleOutlined />} onClick={() => navigate('/tasks')}>
                摄取任务
              </Button>
            </Space>
          </SectionCard>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={14}>
          <SectionCard title="最近文档" extra={<Button type="link" onClick={() => navigate('/tasks')}>查看任务</Button>}>
            <List
              dataSource={stats.recent_documents}
              locale={{ emptyText: '暂无文档' }}
              renderItem={(doc) => (
                <List.Item extra={<StatusTag status={doc.status} />}>
                  <List.Item.Meta
                    title={doc.title}
                    description={
                      <Space size="small" wrap>
                        <span>{doc.id}</span>
                        <span>·</span>
                        <span>{doc.chunk_count} chunks</span>
                        <span>·</span>
                        <RelativeTime value={doc.updated_at} />
                      </Space>
                    }
                  />
                </List.Item>
              )}
            />
          </SectionCard>
        </Col>
        <Col xs={24} lg={10}>
          <SectionCard title="失败任务">
            <List
              dataSource={stats.failed_tasks}
              locale={{ emptyText: '没有失败任务' }}
              renderItem={(task) => (
                <List.Item extra={<StatusTag status={task.status} />}>
                  <List.Item.Meta
                    title={`${task.document_id} · ${task.stage}`}
                    description={
                      <Space size="small" wrap>
                        <span>{task.error_code ?? '未知错误'}</span>
                        <span>·</span>
                        <RelativeTime value={task.updated_at} />
                      </Space>
                    }
                  />
                </List.Item>
              )}
            />
          </SectionCard>
        </Col>
      </Row>
    </div>
  );
}
