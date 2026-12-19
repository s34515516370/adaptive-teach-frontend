import { useState } from 'react';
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
  type TableColumnsType,
} from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import {
  ErrorState,
  PageHeader,
  StatusTag,
  formatDate,
  roleLabel,
  useAdminRoles,
  useAdminUsers,
  useApi,
  usePrincipal,
  useTenant,
} from '@edu-kb/shared';
import type { User } from '@edu-kb/shared';

interface CreateUserValues {
  tenant_id?: string;
  username: string;
  display_name?: string;
  email: string;
  roles: string[];
}

export default function AdminUsersPage() {
  const api = useApi();
  const queryClient = useQueryClient();
  const { message } = App.useApp();
  const { tenantId, tenants, isPlatformAdmin } = useTenant();
  const { roles } = usePrincipal();
  const rolesQuery = useAdminRoles();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm<CreateUserValues>();

  const usersQuery = useAdminUsers({
    page,
    page_size: pageSize,
    q: q || undefined,
    role: role || undefined,
    status: status || undefined,
    tenant_id: tenantId || undefined,
  });

  const canCreate = roles.some((item) => ['platform-admin', 'tenant-admin'].includes(item));

  const createMutation = useMutation({
    mutationFn: (values: CreateUserValues) => api.adminCreateUser(values),
    onSuccess: () => {
      message.success('用户已邀请');
      setOpen(false);
      form.resetFields();
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
    onError: (error) => message.error((error as Error).message),
  });

  const columns: TableColumnsType<User> = [
    {
      title: '用户',
      dataIndex: 'display_name',
      width: 220,
      render: (_, user) => (
        <Space direction="vertical" size={0}>
          <span style={{ fontWeight: 500 }}>{user.display_name}</span>
          <span style={{ color: '#8c8c8c', fontSize: 12 }}>@{user.username}</span>
        </Space>
      ),
    },
    { title: '邮箱', dataIndex: 'email', width: 220 },
    {
      title: '角色',
      dataIndex: 'roles',
      width: 220,
      render: (value: string[]) => (
        <Space wrap>{value.map((item) => <Tag key={item}>{roleLabel(item)}</Tag>)}</Space>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (value: string) => <StatusTag status={value} />,
    },
    { title: '租户', dataIndex: 'tenant_id', width: 150 },
    {
      title: '最近登录',
      dataIndex: 'last_login_at',
      width: 180,
      render: (value: string) => (value ? formatDate(value) : '-'),
    },
  ];

  return (
    <div>
      <PageHeader
        title="用户与角色"
        subtitle="租户用户、角色与状态"
        extra={
          canCreate ? (
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>
              邀请用户
            </Button>
          ) : null
        }
      />

      <Alert
        style={{ marginBottom: 16 }}
        type="info"
        showIcon
        message="用户与角色持久化"
        description="用户与角色写入 PostgreSQL（catalog）；登录由 Keycloak OIDC 验证，tenant_id 与角色来自 token claim。邀请用户当前状态为待同步。"
      />

      <Space wrap style={{ marginBottom: 16 }}>
        <Input.Search
          placeholder="搜索姓名、用户名或邮箱"
          allowClear
          style={{ width: 260 }}
          onSearch={(value) => {
            setQ(value.trim());
            setPage(1);
          }}
        />
        <Select
          value={role || undefined}
          placeholder="全部角色"
          allowClear
          style={{ width: 160 }}
          loading={rolesQuery.isLoading}
          options={(rolesQuery.data?.items ?? []).map((item) => ({ value: item.name, label: roleLabel(item.name) }))}
          onChange={(value) => {
            setRole(value ?? '');
            setPage(1);
          }}
        />
        <Select
          value={status || undefined}
          placeholder="全部状态"
          allowClear
          style={{ width: 140 }}
          options={[
            { value: 'active', label: '启用' },
            { value: 'invited', label: '待激活' },
          ]}
          onChange={(value) => {
            setStatus(value ?? '');
            setPage(1);
          }}
        />
      </Space>

      {usersQuery.isError ? (
        <ErrorState error={usersQuery.error} onRetry={() => void usersQuery.refetch()} />
      ) : (
        <Table<User>
          rowKey="id"
          columns={columns}
          dataSource={usersQuery.data?.items ?? []}
          loading={usersQuery.isFetching}
          scroll={{ x: 1100 }}
          pagination={{
            current: page,
            pageSize,
            total: usersQuery.data?.total ?? 0,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50'],
            showTotal: (total) => `共 ${total} 条`,
            onChange: (nextPage, nextSize) => {
              setPage(nextPage);
              setPageSize(nextSize);
            },
          }}
        />
      )}

      <Modal
        title="邀请用户"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={createMutation.isPending}
        okText="邀请"
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{
            tenant_id: tenantId || tenants[0]?.id,
            roles: ['teacher'],
          }}
          onFinish={(values) => createMutation.mutate(values)}
        >
          {isPlatformAdmin ? (
            <Form.Item name="tenant_id" label="租户" rules={[{ required: true, message: '请选择租户' }]}>
              <Select options={tenants.map((tenant) => ({ value: tenant.id, label: tenant.name }))} />
            </Form.Item>
          ) : null}
          <Form.Item name="username" label="用户名" rules={[{ required: true, message: '请输入用户名' }]}>
            <Input placeholder="例如：teacher-2" />
          </Form.Item>
          <Form.Item name="display_name" label="显示名称">
            <Input placeholder="例如：王老师" />
          </Form.Item>
          <Form.Item
            name="email"
            label="邮箱"
            rules={[
              { required: true, message: '请输入邮箱' },
              { type: 'email', message: '邮箱格式不正确' },
            ]}
          >
            <Input placeholder="name@example.com" />
          </Form.Item>
          <Form.Item name="roles" label="角色" rules={[{ required: true, message: '请选择角色' }]}>
            <Select
              mode="multiple"
              options={(rolesQuery.data?.items ?? []).map((item) => ({
                value: item.name,
                label: roleLabel(item.name),
              }))}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
