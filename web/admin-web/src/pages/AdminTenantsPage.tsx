import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  App,
  Button,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  type TableColumnsType,
} from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import {
  ErrorState,
  PageHeader,
  StatusTag,
  formatDate,
  useAdminTenants,
  useApi,
} from '@edu-kb/shared';
import type { Tenant } from '@edu-kb/shared';

export default function AdminTenantsPage() {
  const navigate = useNavigate();
  const api = useApi();
  const queryClient = useQueryClient();
  const { message } = App.useApp();
  const tenantsQuery = useAdminTenants();
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm<{ name: string; plan: string }>();

  const createMutation = useMutation({
    mutationFn: (values: { name: string; plan: string }) => api.adminCreateTenant(values),
    onSuccess: () => {
      message.success('租户已创建');
      setOpen(false);
      form.resetFields();
      void queryClient.invalidateQueries({ queryKey: ['admin', 'tenants'] });
    },
    onError: (error) => message.error((error as Error).message),
  });

  const columns: TableColumnsType<Tenant> = [
    {
      title: '租户',
      dataIndex: 'name',
      render: (_, tenant) => (
        <Space direction="vertical" size={0}>
          <Typography.Text strong>{tenant.name}</Typography.Text>
          <Typography.Text type="secondary">{tenant.id}</Typography.Text>
        </Space>
      ),
    },
    {
      title: '套餐',
      dataIndex: 'plan',
      width: 120,
      render: (value: string) => <Tag color="blue">{value}</Tag>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (value: string) => <StatusTag status={value} />,
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      width: 180,
      render: (value: string) => formatDate(value),
    },
    {
      title: '操作',
      key: 'actions',
      width: 140,
      render: (_, tenant) => (
        <Button type="link" onClick={() => navigate(`/users?tenant_id=${tenant.id}`)}>
          查看用户
        </Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="租户管理"
        subtitle="平台租户、套餐与状态（仅平台管理员）"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>
            新建租户
          </Button>
        }
      />

      <Alert
        className="mock-banner"
        type="info"
        showIcon
        message="catalog 租户"
        description="租户与默认配额写入 PostgreSQL；独立索引分区与 Keycloak 组织同步在 Stage 3 接入。"
      />

      {tenantsQuery.isError ? (
        <ErrorState error={tenantsQuery.error} onRetry={() => void tenantsQuery.refetch()} />
      ) : (
        <Table<Tenant>
          rowKey="id"
          columns={columns}
          dataSource={tenantsQuery.data?.items ?? []}
          loading={tenantsQuery.isFetching}
          pagination={false}
        />
      )}

      <Modal
        title="新建租户"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={createMutation.isPending}
        okText="创建"
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{ plan: 'trial' }}
          onFinish={(values) => createMutation.mutate(values)}
        >
          <Form.Item name="name" label="租户名称" rules={[{ required: true, message: '请输入租户名称' }]}>
            <Input placeholder="例如：示例教育集团" />
          </Form.Item>
          <Form.Item name="plan" label="套餐" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'trial', label: 'Trial' },
                { value: 'pro', label: 'Pro' },
                { value: 'enterprise', label: 'Enterprise' },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
