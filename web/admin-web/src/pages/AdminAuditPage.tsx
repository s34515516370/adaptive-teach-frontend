import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Button, Select, Space, Table, Tag, Typography, type TableColumnsType } from 'antd';
import { CheckCircleOutlined, DownloadOutlined, ReloadOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import {
  ErrorState,
  PageHeader,
  formatDate,
  useAdminAudit,
  useAdminAuditExports,
  useApi,
  useTenant,
} from '@edu-kb/shared';
import type { AuditEvent, AuditExportRequest } from '@edu-kb/shared';

const ACTIONS = [
  'document.upload',
  'document.index.upsert',
  'document.ingest.complete',
  'document.delete',
  'document.retry',
  'search.execute',
  'chat.answer',
  'admin.quota.update',
  'model.update',
  'audit.export.request',
  'audit.export.approved',
  'audit.export.rejected',
];

function actionColor(action: string): string {
  if (action.startsWith('document')) return 'blue';
  if (action.startsWith('chat') || action.startsWith('search')) return 'green';
  if (action.startsWith('admin') || action.startsWith('model')) return 'orange';
  if (action.startsWith('audit')) return 'purple';
  return 'default';
}

export default function AdminAuditPage() {
  const api = useApi();
  const queryClient = useQueryClient();
  const { tenantId } = useTenant();
  const { message, modal } = App.useApp();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [action, setAction] = useState('');

  const auditQuery = useAdminAudit({
    page,
    page_size: pageSize,
    action: action || undefined,
    tenant_id: tenantId || undefined,
  });
  const exportsQuery = useAdminAuditExports(tenantId || undefined);

  const refreshAll = () => {
    void auditQuery.refetch();
    void queryClient.invalidateQueries({ queryKey: ['admin', 'audit-exports'] });
  };

  const createExport = useMutation({
    mutationFn: () =>
      api.adminCreateAuditExport({
        action: action || undefined,
        tenant_id: tenantId || undefined,
      }),
    onSuccess: (item) => {
      message.success(`导出申请已提交：${item.id}`);
      refreshAll();
    },
    onError: (error) => message.error((error as Error).message),
  });

  const decideExport = useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }) =>
      api.adminDecideAuditExport(id, approve),
    onSuccess: (_item, vars) => {
      message.success(vars.approve ? '导出已批准' : '导出已拒绝');
      refreshAll();
    },
    onError: (error) => message.error((error as Error).message),
  });

  const verifyChain = useMutation({
    mutationFn: () => api.adminVerifyAudit(tenantId || undefined),
    onSuccess: (result) => {
      if (result.valid) {
        message.success(`哈希链校验通过（${result.count} 条事件）`);
      } else {
        message.error(`哈希链校验失败，断点事件：${result.broken_at}`);
      }
    },
    onError: (error) => message.error((error as Error).message),
  });

  const downloadExport = async (item: AuditExportRequest) => {
    try {
      const ticket = await api.adminDownloadAuditExport(item.id);
      window.open(ticket.url, '_blank', 'noopener,noreferrer');
    } catch (error) {
      message.error((error as Error).message);
    }
  };

  const columns: TableColumnsType<AuditEvent> = [
    {
      title: '时间',
      dataIndex: 'created_at',
      width: 170,
      render: (value: string) => formatDate(value),
    },
    { title: '操作者', dataIndex: 'actor', width: 130 },
    {
      title: '动作',
      dataIndex: 'action',
      width: 190,
      render: (value: string) => <Tag color={actionColor(value)}>{value}</Tag>,
    },
    {
      title: '资源',
      key: 'resource',
      width: 220,
      render: (_, event) => (
        <Space direction="vertical" size={0}>
          <Typography.Text>{event.resource_type}</Typography.Text>
          <Typography.Text type="secondary">{event.resource_id}</Typography.Text>
        </Space>
      ),
    },
    { title: '详情', dataIndex: 'detail', ellipsis: true },
    { title: 'IP', dataIndex: 'ip', width: 130 },
  ];

  const exportColumns: TableColumnsType<AuditExportRequest> = [
    { title: '申请 ID', dataIndex: 'id', width: 200 },
    {
      title: '范围',
      dataIndex: 'action',
      width: 160,
      render: (value: string) => value || '全部动作',
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 110,
      render: (value: string) => {
        if (value === 'approved') return <Tag color="green">已批准</Tag>;
        if (value === 'rejected') return <Tag color="red">已拒绝</Tag>;
        return <Tag color="gold">待审批</Tag>;
      },
    },
    { title: '申请人', dataIndex: 'requested_by', width: 140 },
    {
      title: '申请时间',
      dataIndex: 'created_at',
      width: 170,
      render: (value: string) => formatDate(value),
    },
    { title: '审批人', dataIndex: 'approved_by', width: 140 },
    {
      title: '操作',
      key: 'actions',
      width: 220,
      render: (_, item) => (
        <Space size="small">
          {item.status === 'pending' ? (
            <>
              <Button
                size="small"
                type="primary"
                loading={decideExport.isPending}
                onClick={() =>
                  modal.confirm({
                    title: '批准此导出申请？',
                    content: '将生成脱敏 CSV（PII 掩码 + 审计 ID 水印）并写入对象存储。',
                    okText: '批准',
                    onOk: () => decideExport.mutateAsync({ id: item.id, approve: true }),
                  })
                }
              >
                批准
              </Button>
              <Button
                size="small"
                danger
                loading={decideExport.isPending}
                onClick={() => decideExport.mutate({ id: item.id, approve: false })}
              >
                拒绝
              </Button>
            </>
          ) : null}
          {item.status === 'approved' ? (
            <Button size="small" icon={<DownloadOutlined />} onClick={() => void downloadExport(item)}>
              下载
            </Button>
          ) : null}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="审计日志"
        subtitle="操作、检索、问答与模型调用的 append-only 审计"
        extra={
          <Space wrap>
            <Button icon={<ReloadOutlined />} onClick={refreshAll}>
              刷新
            </Button>
            <Button
              icon={<SafetyCertificateOutlined />}
              loading={verifyChain.isPending}
              onClick={() => verifyChain.mutate()}
            >
              校验哈希链
            </Button>
            <Button
              type="primary"
              icon={<DownloadOutlined />}
              loading={createExport.isPending}
              onClick={() => createExport.mutate()}
            >
              申请导出
            </Button>
          </Space>
        }
      />

      <Alert
        style={{ marginBottom: 16 }}
        type="info"
        showIcon
        message="审计默认不记录 prompt / response 原文"
        description="审计事件由 catalog 追加写入 PostgreSQL，append-only 触发器 + 每租户 SHA-256 哈希链；导出需申请审批，生成脱敏 CSV（PII 掩码）并带审计 ID 水印。"
      />

      <Space wrap style={{ marginBottom: 16 }}>
        <Select
          value={action || undefined}
          placeholder="全部动作"
          allowClear
          style={{ width: 220 }}
          options={ACTIONS.map((item) => ({ value: item, label: item }))}
          onChange={(value) => {
            setAction(value ?? '');
            setPage(1);
          }}
        />
      </Space>

      {auditQuery.isError ? (
        <ErrorState error={auditQuery.error} onRetry={() => void auditQuery.refetch()} />
      ) : (
        <Table<AuditEvent>
          rowKey="id"
          columns={columns}
          dataSource={auditQuery.data?.items ?? []}
          loading={auditQuery.isFetching}
          scroll={{ x: 1100 }}
          pagination={{
            current: page,
            pageSize,
            total: auditQuery.data?.total ?? 0,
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

      <Typography.Title level={5} style={{ marginTop: 24 }}>
        <CheckCircleOutlined /> 审计导出申请
      </Typography.Title>
      <Table<AuditExportRequest>
        rowKey="id"
        size="small"
        columns={exportColumns}
        dataSource={exportsQuery.data?.items ?? []}
        loading={exportsQuery.isFetching}
        pagination={false}
        scroll={{ x: 1000 }}
        locale={{ emptyText: '暂无导出申请' }}
      />
    </div>
  );
}
