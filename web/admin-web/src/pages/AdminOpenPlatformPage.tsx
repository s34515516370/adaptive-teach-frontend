import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  App,
  Button,
  Card,
  Input,
  InputNumber,
  List,
  Modal,
  Select,
  Space,
  Switch,
  Table,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import type { TableColumnsType } from 'antd';
import { DeleteOutlined, GlobalOutlined, KeyOutlined, PlusOutlined, ReloadOutlined, SaveOutlined } from '@ant-design/icons';
import {
  PageHeader,
  SectionCard,
  useApi,
} from '@edu-kb/shared';
import type { APIKey, WebhookSubscription, WebhookDeliveryRecord, SearchWeights } from '@edu-kb/shared';

const SCOPES = [
  { value: 'documents:read', label: 'documents:read' },
  { value: 'search:read', label: 'search:read' },
  { value: 'chat:write', label: 'chat:write' },
  { value: 'documents:write', label: 'documents:write' },
  { value: 'admin', label: 'admin' },
];

export default function AdminOpenPlatformPage() {
  const api = useApi();
  const queryClient = useQueryClient();
  const { message } = App.useApp();
  const [keyName, setKeyName] = useState('');
  const [scopes, setScopes] = useState<string[]>(['search:read']);
  const [createdKey, setCreatedKey] = useState('');
  const [hookURL, setHookURL] = useState('');
  const [events, setEvents] = useState<string[]>(['document.completed']);
  const [weights, setWeights] = useState<SearchWeights>({ vector_weight: 1, bm25_weight: 1, rerank_weight: 1, min_score: 0.3 });
  const [deliveriesFor, setDeliveriesFor] = useState<WebhookSubscription | null>(null);

  const keysQuery = useQuery({ queryKey: ['admin-api-keys'], queryFn: ({ signal }) => api.adminListAPIKeys(signal) });
  const hooksQuery = useQuery({ queryKey: ['admin-webhooks'], queryFn: ({ signal }) => api.adminListWebhooks(signal) });
  const weightsQuery = useQuery({ queryKey: ['admin-search-config'], queryFn: ({ signal }) => api.adminGetSearchConfig(signal) });
  const deliveriesQuery = useQuery({
    queryKey: ['admin-webhook-deliveries', deliveriesFor?.id],
    queryFn: ({ signal }) => api.adminListWebhookDeliveries(deliveriesFor!.id, { page_size: 20 }, signal),
    enabled: Boolean(deliveriesFor),
    refetchInterval: deliveriesFor ? 5000 : false,
  });

  useEffect(() => {
    if (weightsQuery.data) setWeights(weightsQuery.data);
  }, [weightsQuery.data]);

  const createKey = async () => {
    if (!keyName.trim()) {
      message.warning('请填写 API key 名称');
      return;
    }
    try {
      const created = await api.adminCreateAPIKey({ name: keyName.trim(), scopes });
      setCreatedKey(created.key);
      setKeyName('');
      void queryClient.invalidateQueries({ queryKey: ['admin-api-keys'] });
      message.success('API key 已创建，仅显示一次');
    } catch (error) {
      message.error((error as Error).message);
    }
  };

  const createHook = async () => {
    if (!hookURL.trim()) {
      message.warning('请填写 WebHook URL');
      return;
    }
    try {
      await api.adminCreateWebhook({ url: hookURL.trim(), events });
      setHookURL('');
      void queryClient.invalidateQueries({ queryKey: ['admin-webhooks'] });
      message.success('WebHook 已创建');
    } catch (error) {
      message.error((error as Error).message);
    }
  };

  const retryDelivery = async (deliveryId: string) => {
    if (!deliveriesFor) return;
    try {
      await api.adminRetryWebhookDelivery(deliveriesFor.id, deliveryId);
      void queryClient.invalidateQueries({ queryKey: ['admin-webhook-deliveries', deliveriesFor.id] });
      message.success('投递已重新排队');
    } catch (error) {
      message.error((error as Error).message);
    }
  };

  const deliveryColumns: TableColumnsType<WebhookDeliveryRecord> = [
    { title: '事件', dataIndex: 'event', width: 170 },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (value: string) => {
        const color = value === 'delivered' ? 'green' : value === 'dead' ? 'red' : 'gold';
        return <Tag color={color}>{value}</Tag>;
      },
    },
    { title: '尝试', dataIndex: 'attempts', width: 70, align: 'right' },
    {
      title: '下次尝试',
      dataIndex: 'next_attempt_at',
      width: 180,
      render: (value: string) => new Date(value).toLocaleString(),
    },
    {
      title: '最近错误',
      dataIndex: 'last_error',
      render: (value: string) => (value ? <Typography.Text type="danger">{value}</Typography.Text> : '—'),
    },
    {
      title: '操作',
      key: 'actions',
      width: 90,
      render: (_, record) =>
        record.status === 'pending' ? (
          '—'
        ) : (
          <Button size="small" type="link" onClick={() => void retryDelivery(record.id)}>
            重试
          </Button>
        ),
    },
  ];

  const saveWeights = async () => {
    try {
      await api.adminPutSearchConfig(weights);
      void queryClient.invalidateQueries({ queryKey: ['admin-search-config'] });
      message.success('检索权重已保存并写入审计');
    } catch (error) {
      message.error((error as Error).message);
    }
  };

  const keyColumns: TableColumnsType<APIKey> = [
    { title: '名称', dataIndex: 'name' },
    { title: '前缀', dataIndex: 'key_prefix', render: (value) => <Typography.Text code>{value}…</Typography.Text> },
    { title: 'Scopes', dataIndex: 'scopes', render: (value: string[]) => <Space wrap>{value.map((scope) => <Tag key={scope}>{scope}</Tag>)}</Space> },
    {
      title: '状态',
      width: 100,
      render: (_, key) => (key.revoked_at ? <Tag color="red">已撤销</Tag> : <Tag color="green">有效</Tag>),
    },
    {
      title: '操作',
      width: 90,
      render: (_, key) => (
        <Button
          size="small"
          danger
          icon={<DeleteOutlined />}
          disabled={Boolean(key.revoked_at)}
          onClick={async () => {
            try {
              await api.adminRevokeAPIKey(key.id);
              void queryClient.invalidateQueries({ queryKey: ['admin-api-keys'] });
            } catch (error) {
              message.error((error as Error).message);
            }
          }}
        />
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="开放平台"
        subtitle="API key、WebHook 与检索权重；密钥不落库、不写日志"
        extra={<Tag color="blue">R1.1</Tag>}
      />
      <Tabs
        items={[
          {
            key: 'keys',
            label: <Space><KeyOutlined />API Keys</Space>,
            children: (
              <Space direction="vertical" size={16} style={{ width: '100%' }}>
                {createdKey ? (
                  <Alert
                    type="success"
                    showIcon
                    message="API key 仅显示一次，请立即复制保存"
                    description={<Typography.Text code copyable>{createdKey}</Typography.Text>}
                    closable
                    onClose={() => setCreatedKey('')}
                  />
                ) : null}
                <SectionCard title="创建 API key">
                  <Space wrap>
                    <Input value={keyName} onChange={(event) => setKeyName(event.target.value)} placeholder="名称，例如 教务同步脚本" style={{ width: 260 }} />
                    <Select mode="multiple" value={scopes} onChange={setScopes} options={SCOPES} style={{ minWidth: 280 }} />
                    <Button type="primary" icon={<PlusOutlined />} onClick={createKey}>
                      创建
                    </Button>
                  </Space>
                </SectionCard>
                <Table<APIKey>
                  rowKey="id"
                  columns={keyColumns}
                  dataSource={keysQuery.data?.keys ?? []}
                  loading={keysQuery.isLoading}
                  pagination={false}
                />
              </Space>
            ),
          },
          {
            key: 'webhooks',
            label: <Space><GlobalOutlined />WebHooks</Space>,
            children: (
              <Space direction="vertical" size={16} style={{ width: '100%' }}>
                <SectionCard title="新增 WebHook">
                  <Space wrap>
                    <Input value={hookURL} onChange={(event) => setHookURL(event.target.value)} placeholder="https://example.com/hooks/edu-kb" style={{ width: 360 }} />
                    <Select
                      mode="multiple"
                      value={events}
                      onChange={setEvents}
                      style={{ minWidth: 240 }}
                      options={[
                        { value: 'document.completed', label: 'document.completed' },
                        { value: 'document.failed', label: 'document.failed' },
                        { value: '*', label: '*' },
                      ]}
                    />
                    <Button type="primary" icon={<PlusOutlined />} onClick={createHook}>
                      新增
                    </Button>
                  </Space>
                  <Alert
                    style={{ marginTop: 12 }}
                    type="info"
                    showIcon
                    message="投递使用 HMAC-SHA256 签名（X-KB-Signature），失败按指数退避重试，5 次后进入 dead 队列。"
                  />
                </SectionCard>
                <List
                  bordered
                  dataSource={hooksQuery.data?.webhooks ?? []}
                  locale={{ emptyText: '还没有 WebHook' }}
                  renderItem={(hook: WebhookSubscription) => (
                    <List.Item
                      actions={[
                        <Button key="deliveries" size="small" onClick={() => setDeliveriesFor(hook)}>
                          投递记录
                        </Button>,
                        <Switch
                          key="toggle"
                          checked={hook.active}
                          onChange={async (checked) => {
                            try {
                              await api.adminUpdateWebhook(hook.id, { active: checked });
                              void queryClient.invalidateQueries({ queryKey: ['admin-webhooks'] });
                            } catch (error) {
                              message.error((error as Error).message);
                            }
                          }}
                        />,
                      ]}
                    >
                      <List.Item.Meta
                        title={<Typography.Text code>{hook.url}</Typography.Text>}
                        description={<Space wrap>{hook.events.map((event) => <Tag key={event}>{event}</Tag>)} <Tag>{hook.secret_ref}</Tag></Space>}
                      />
                    </List.Item>
                  )}
                />
                <Modal
                  open={Boolean(deliveriesFor)}
                  onCancel={() => setDeliveriesFor(null)}
                  footer={null}
                  width={920}
                  title={deliveriesFor ? `投递记录 · ${deliveriesFor.url}` : '投递记录'}
                >
                  <Table<WebhookDeliveryRecord>
                    rowKey="id"
                    columns={deliveryColumns}
                    dataSource={deliveriesQuery.data?.items ?? []}
                    loading={deliveriesQuery.isLoading}
                    pagination={false}
                    locale={{ emptyText: '暂无投递记录' }}
                  />
                  <Alert
                    style={{ marginTop: 12 }}
                    type="info"
                    showIcon
                    message="dead 表示 5 次重试后进入本地死信队列；点击重试会重置尝试次数并立即排入下一轮投递。"
                  />
                </Modal>
              </Space>
            ),
          },
          {
            key: 'weights',
            label: '检索权重',
            children: (
              <Card bordered={false}>
                <Space direction="vertical" size={16} style={{ width: '100%' }}>
                  <Typography.Text type="secondary">
                    权重写入租户配置后立即生效：向量与 BM25 参与 RRF，min_score 作为 rerank 阈值。变更记录操作者与时间。
                  </Typography.Text>
                  <Space wrap size="large">
                    <div>
                      <div>向量权重</div>
                      <InputNumber min={0} max={5} step={0.1} value={weights.vector_weight} onChange={(value) => setWeights({ ...weights, vector_weight: value ?? 1 })} />
                    </div>
                    <div>
                      <div>BM25 权重</div>
                      <InputNumber min={0} max={5} step={0.1} value={weights.bm25_weight} onChange={(value) => setWeights({ ...weights, bm25_weight: value ?? 1 })} />
                    </div>
                    <div>
                      <div>Rerank 权重</div>
                      <InputNumber min={0} max={1} step={0.05} value={weights.rerank_weight} onChange={(value) => setWeights({ ...weights, rerank_weight: value ?? 1 })} />
                    </div>
                    <div>
                      <div>最低分阈值</div>
                      <InputNumber min={0} max={1} step={0.05} value={weights.min_score} onChange={(value) => setWeights({ ...weights, min_score: value ?? 0.3 })} />
                    </div>
                  </Space>
                  <Space>
                    <Button type="primary" icon={<SaveOutlined />} onClick={saveWeights}>
                      保存
                    </Button>
                    <Button icon={<ReloadOutlined />} onClick={() => void weightsQuery.refetch()} loading={weightsQuery.isFetching}>
                      重置
                    </Button>
                  </Space>
                </Space>
              </Card>
            ),
          },
        ]}
      />
    </div>
  );
}
