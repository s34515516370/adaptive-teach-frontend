import { Alert, Button, Card, Col, List, Row, Space, Tag, Typography } from 'antd';
import {
  CloudUploadOutlined,
  DatabaseOutlined,
  FileTextOutlined,
  MessageOutlined,
  ReloadOutlined,
  SearchOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import {
  DataSourceBadge,
  ErrorState,
  FileTypeIcon,
  PageHeader,
  RelativeTime,
  SectionCard,
  StatCard,
  StatusTag,
  UsageBars,
  formatBytes,
  formatNumber,
  useMe,
  useRuntimeConfig,
  useStats,
  useTenant,
} from '@edu-kb/shared';

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 6) return '夜深了';
  if (hour < 12) return '早上好';
  if (hour < 18) return '下午好';
  return '晚上好';
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const runtime = useRuntimeConfig();
  const { tenantId, tenant } = useTenant();
  const me = useMe();
  const statsQuery = useStats(tenantId);

  const header = (
    <PageHeader
      title={`${greeting()}，${me.data?.user.display_name ?? '老师'}`}
      subtitle={`${tenant?.name ?? '当前租户'} · 知识库运行概览`}
      extra={
        <Space wrap>
          <Button icon={<ReloadOutlined />} onClick={() => void statsQuery.refetch()}>
            刷新
          </Button>
          <Button type="primary" icon={<CloudUploadOutlined />} onClick={() => navigate('/documents?upload=1')}>
            上传文档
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
            ? 'catalog 未配置且网关以 DEMO_MODE=1 运行；下方统计与列表来自进程内种子数据，不代表真实租户数据。'
            : '文件经预签名 URL 直传 MinIO，ingestion 解析分块后回写 catalog；统计与列表来自实时接口。'
        }
      />

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} xl={6}>
          <StatCard
            title="文档总数"
            value={formatNumber(stats.documents)}
            hint={`${formatNumber(stats.chunks)} 个 chunk 已索引`}
            icon={<FileTextOutlined />}
            tone="blue"
          />
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <StatCard
            title="存储用量"
            value={formatBytes(stats.storage_bytes)}
            hint={`租户 ${tenant?.name ?? '-'}`}
            icon={<DatabaseOutlined />}
            tone="purple"
          />
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <StatCard
            title="运行中的任务"
            value={formatNumber(stats.tasks_running)}
            hint={`${formatNumber(stats.tasks_failed)} 个失败任务`}
            icon={<ThunderboltOutlined />}
            tone={stats.tasks_failed > 0 ? 'orange' : 'green'}
          />
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <StatCard
            title="本月 tokens"
            value={formatNumber(stats.token_month)}
            hint="问答与检索用量"
            icon={<MessageOutlined />}
            tone="green"
          />
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={15}>
          <SectionCard
            title="近 7 天模型调用"
            extra={<Tag color="blue">R1</Tag>}
          >
            <UsageBars data={stats.usage} />
          </SectionCard>
        </Col>
        <Col xs={24} lg={9}>
          <SectionCard title="快捷入口">
            <Space direction="vertical" size="middle" style={{ width: '100%' }}>
              <Button block size="large" icon={<CloudUploadOutlined />} onClick={() => navigate('/documents?upload=1')}>
                上传文档
              </Button>
              <Button block size="large" icon={<SearchOutlined />} onClick={() => navigate('/search')}>
                检索知识库
              </Button>
              <Button block size="large" icon={<MessageOutlined />} onClick={() => navigate('/chat')}>
                发起问答
              </Button>
            </Space>
          </SectionCard>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={15}>
          <SectionCard
            title="最近文档"
            extra={<Button type="link" onClick={() => navigate('/documents')}>查看全部</Button>}
          >
            <List
              dataSource={stats.recent_documents}
              locale={{ emptyText: '暂无文档' }}
              renderItem={(doc) => (
                <List.Item
                  style={{ cursor: 'pointer' }}
                  onClick={() => navigate(`/documents/${doc.id}`)}
                  extra={<StatusTag status={doc.status} />}
                >
                  <List.Item.Meta
                    avatar={<FileTypeIcon mime={doc.mime} size={22} />}
                    title={doc.title}
                    description={
                      <Space size="small" wrap>
                        <span>{doc.chunk_count} chunks</span>
                        <span>·</span>
                        <span>{formatBytes(doc.size)}</span>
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
        <Col xs={24} lg={9}>
          <SectionCard title="需要处理">
            <List
              dataSource={stats.failed_tasks}
              locale={{ emptyText: '没有失败任务' }}
              renderItem={(task) => (
                <List.Item>
                  <List.Item.Meta
                    title={
                      <Typography.Text>
                        {task.document_id} · {task.stage}
                      </Typography.Text>
                    }
                    description={
                      <Space size="small" wrap>
                        <span>{task.error_code ?? '未知错误'}</span>
                        <span>·</span>
                        <RelativeTime value={task.updated_at} />
                      </Space>
                    }
                  />
                  <StatusTag status={task.status} />
                </List.Item>
              )}
            />
          </SectionCard>
        </Col>
      </Row>
    </div>
  );
}
