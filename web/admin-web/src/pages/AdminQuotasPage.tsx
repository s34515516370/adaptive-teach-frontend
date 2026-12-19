import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  App,
  Button,
  Form,
  InputNumber,
  Modal,
  Progress,
  Space,
  Table,
  Typography,
  type TableColumnsType,
} from 'antd';
import {
  ErrorState,
  PageHeader,
  formatBytes,
  formatNumber,
  useAdminQuotas,
  useApi,
  useTenant,
} from '@edu-kb/shared';
import type { Quota } from '@edu-kb/shared';

interface QuotaFormValues {
  qps: number;
  qpm: number;
  storage_gb: number;
  doc_limit: number;
  token_month: number;
}

function percent(used: number, limit: number): number {
  if (!limit) return 0;
  return Math.min(100, Math.round((used / limit) * 100));
}

export default function AdminQuotasPage() {
  const api = useApi();
  const queryClient = useQueryClient();
  const { message } = App.useApp();
  const { tenantId, tenants } = useTenant();
  const quotasQuery = useAdminQuotas(tenantId || undefined);
  const [editing, setEditing] = useState<Quota | null>(null);
  const [form] = Form.useForm<QuotaFormValues>();

  const saveMutation = useMutation({
    mutationFn: (values: QuotaFormValues) =>
      api.adminUpdateQuota(editing?.tenant_id as string, {
        qps: values.qps,
        qpm: values.qpm,
        storage_bytes: Math.round(values.storage_gb * 1024 * 1024 * 1024),
        doc_limit: values.doc_limit,
        token_month: values.token_month,
      }),
    onSuccess: () => {
      message.success('配额已更新');
      setEditing(null);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'quotas'] });
    },
    onError: (error) => message.error((error as Error).message),
  });

  const tenantName = (id: string) => tenants.find((tenant) => tenant.id === id)?.name ?? id;

  const columns: TableColumnsType<Quota> = [
    {
      title: '租户',
      dataIndex: 'tenant_id',
      width: 220,
      render: (value: string) => (
        <Space direction="vertical" size={0}>
          <Typography.Text strong>{tenantName(value)}</Typography.Text>
          <Typography.Text type="secondary">{value}</Typography.Text>
        </Space>
      ),
    },
    {
      title: 'QPS / QPM',
      key: 'rate',
      width: 130,
      render: (_, quota) => `${quota.qps} / ${quota.qpm}`,
    },
    {
      title: '存储',
      key: 'storage',
      width: 220,
      render: (_, quota) => (
        <div>
          <Progress percent={percent(quota.storage_used, quota.storage_bytes)} size="small" />
          <Typography.Text type="secondary">
            {formatBytes(quota.storage_used)} / {formatBytes(quota.storage_bytes)}
          </Typography.Text>
        </div>
      ),
    },
    {
      title: '文档',
      key: 'docs',
      width: 200,
      render: (_, quota) => (
        <div>
          <Progress percent={percent(quota.doc_count, quota.doc_limit)} size="small" />
          <Typography.Text type="secondary">
            {formatNumber(quota.doc_count)} / {formatNumber(quota.doc_limit)}
          </Typography.Text>
        </div>
      ),
    },
    {
      title: '本月 tokens',
      key: 'tokens',
      width: 220,
      render: (_, quota) => (
        <div>
          <Progress percent={percent(quota.token_month_used, quota.token_month)} size="small" />
          <Typography.Text type="secondary">
            {formatNumber(quota.token_month_used)} / {formatNumber(quota.token_month)}
          </Typography.Text>
        </div>
      ),
    },
    {
      title: '操作',
      key: 'actions',
      width: 90,
      render: (_, quota) => (
        <Button type="link" onClick={() => setEditing(quota)}>
          调整
        </Button>
      ),
    },
  ];

  const initialValues: QuotaFormValues | undefined = editing
    ? {
        qps: editing.qps,
        qpm: editing.qpm,
        storage_gb: Math.round((editing.storage_bytes / (1024 * 1024 * 1024)) * 10) / 10,
        doc_limit: editing.doc_limit,
        token_month: editing.token_month,
      }
    : undefined;

  return (
    <div>
      <PageHeader title="配额管理" subtitle="QPS、存储、文档数与月度 token 配额" />

      <Alert
        className="mock-banner"
        type="info"
        showIcon
        message="catalog 配额"
        description="修改写入 PostgreSQL 配额表并即时生效：gateway 按租户执行 QPS/QPM 令牌桶；catalog 校验文档数与存储上限；model-gateway 校验月度 token 配额。"
      />

      {quotasQuery.isError ? (
        <ErrorState error={quotasQuery.error} onRetry={() => void quotasQuery.refetch()} />
      ) : (
        <Table<Quota>
          rowKey="tenant_id"
          columns={columns}
          dataSource={quotasQuery.data?.items ?? []}
          loading={quotasQuery.isFetching}
          scroll={{ x: 1100 }}
          pagination={false}
        />
      )}

      <Modal
        title={editing ? `调整配额 · ${tenantName(editing.tenant_id)}` : '调整配额'}
        open={Boolean(editing)}
        onCancel={() => setEditing(null)}
        onOk={() => form.submit()}
        confirmLoading={saveMutation.isPending}
        okText="保存"
        destroyOnClose
      >
        <Form
          key={editing?.tenant_id}
          form={form}
          layout="vertical"
          initialValues={initialValues}
          onFinish={(values) => saveMutation.mutate(values)}
        >
          <Space size="large" style={{ display: 'flex' }}>
            <Form.Item name="qps" label="QPS" style={{ flex: 1 }}>
              <InputNumber min={1} max={10000} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="qpm" label="QPM" style={{ flex: 1 }}>
              <InputNumber min={1} max={1000000} style={{ width: '100%' }} />
            </Form.Item>
          </Space>
          <Form.Item name="storage_gb" label="存储上限（GB）">
            <InputNumber min={1} max={102400} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="doc_limit" label="文档上限">
            <InputNumber min={1} max={10000000} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="token_month" label="月度 token 上限">
            <InputNumber min={1000} max={100000000000} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
