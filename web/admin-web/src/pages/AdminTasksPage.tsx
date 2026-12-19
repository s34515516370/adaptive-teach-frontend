import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  App,
  Button,
  Descriptions,
  Divider,
  Drawer,
  Empty,
  Select,
  Space,
  Spin,
  Steps,
  Table,
  Tag,
  Typography,
  type TableColumnsType,
} from 'antd';
import { ReloadOutlined, SyncOutlined } from '@ant-design/icons';
import {
  ErrorState,
  PageHeader,
  RelativeTime,
  StatusTag,
  useAdminTask,
  useAdminTasks,
  useApi,
  usePrincipal,
  useTenant,
} from '@edu-kb/shared';
import type { AuditEvent, IngestTask, Stage } from '@edu-kb/shared';

function stepStatus(value: string): 'finish' | 'process' | 'error' | 'wait' {
  if (value === 'done') return 'finish';
  if (value === 'running') return 'process';
  if (value === 'failed') return 'error';
  return 'wait';
}

export default function AdminTasksPage() {
  const api = useApi();
  const queryClient = useQueryClient();
  const { message } = App.useApp();
  const { tenantId } = useTenant();
  const { roles } = usePrincipal();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [status, setStatus] = useState('');

  const [detailId, setDetailId] = useState<string | null>(null);

  const tasksQuery = useAdminTasks({
    page,
    page_size: pageSize,
    status: status || undefined,
    tenant_id: tenantId || undefined,
  });
  const detailQuery = useAdminTask(detailId, tenantId || undefined);
  const detail = detailQuery.data;

  const canRetry = roles.some((role) => ['platform-admin', 'tenant-admin', 'content-admin'].includes(role));

  const retryMutation = useMutation({
    mutationFn: (id: string) => api.adminRetryTask(id),
    onSuccess: () => {
      message.success('任务已重新排队');
      void queryClient.invalidateQueries({ queryKey: ['admin', 'tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['stats'] });
    },
    onError: (error) => message.error((error as Error).message),
  });

  const columns: TableColumnsType<IngestTask> = [
    {
      title: '任务',
      dataIndex: 'id',
      width: 150,
      render: (value: string) => <Typography.Text code>{value}</Typography.Text>,
    },
    { title: '文档', dataIndex: 'document_id', width: 150 },
    {
      title: '状态',
      dataIndex: 'status',
      width: 110,
      render: (value: string) => <StatusTag status={value} />,
    },
    {
      title: '阶段',
      dataIndex: 'stage',
      width: 120,
      render: (value: string) => <Tag>{value}</Tag>,
    },
    { title: '尝试', dataIndex: 'attempts', width: 80, align: 'right' },
    {
      title: '错误',
      dataIndex: 'error_code',
      width: 180,
      render: (value: string) => (value ? <Typography.Text type="danger">{value}</Typography.Text> : '—'),
    },
    {
      title: '更新时间',
      dataIndex: 'updated_at',
      width: 140,
      render: (value: string) => <RelativeTime value={value} />,
    },
    {
      title: '操作',
      key: 'actions',
      width: 110,
      render: (_, task) =>
        canRetry && ['failed', 'dead'].includes(task.status) ? (
          <Button
            type="link"
            size="small"
            icon={<SyncOutlined />}
            loading={retryMutation.isPending}
            onClick={(event) => {
              event.stopPropagation();
              retryMutation.mutate(task.id);
            }}
          >
            重试
          </Button>
        ) : (
          '—'
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="摄取任务"
        subtitle="解析、分块、向量化与索引任务队列"
        extra={
          <Button icon={<ReloadOutlined />} onClick={() => void tasksQuery.refetch()}>
            刷新
          </Button>
        }
      />

      <Alert
        className="mock-banner"
        type="info"
        showIcon
        message="catalog 任务队列"
        description="排队与重试写入 PostgreSQL；Kafka、摄取 worker 与真实阶段状态已接入；失败任务可在此重试。"
      />

      <Space wrap style={{ marginBottom: 16 }}>
        <Select
          value={status || undefined}
          placeholder="全部状态"
          allowClear
          style={{ width: 160 }}
          options={[
            { value: 'queued', label: '排队中' },
            { value: 'running', label: '运行中' },
            { value: 'completed', label: '已完成' },
            { value: 'failed', label: '失败' },
            { value: 'dead', label: '死信' },
          ]}
          onChange={(value) => {
            setStatus(value ?? '');
            setPage(1);
          }}
        />
      </Space>

      {tasksQuery.isError ? (
        <ErrorState error={tasksQuery.error} onRetry={() => void tasksQuery.refetch()} />
      ) : (
        <Table<IngestTask>
          rowKey="id"
          columns={columns}
          dataSource={tasksQuery.data?.items ?? []}
          loading={tasksQuery.isFetching}
          scroll={{ x: 1100 }}
          onRow={(task) => ({ onClick: () => setDetailId(task.id), style: { cursor: 'pointer' } })}
          pagination={{
            current: page,
            pageSize,
            total: tasksQuery.data?.total ?? 0,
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

      <Drawer
        title={`任务详情 ${detailId ?? ''}`}
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        width={680}
        extra={
          <Button
            icon={<ReloadOutlined />}
            disabled={!detail}
            onClick={() => void detailQuery.refetch()}
          >
            刷新
          </Button>
        }
      >
        {detailQuery.isLoading ? (
          <Spin />
        ) : detailQuery.isError ? (
          <Alert
            type="error"
            showIcon
            message="任务详情加载失败"
            description={(detailQuery.error as Error)?.message}
          />
        ) : detail ? (
          <>
            <Descriptions bordered size="small" column={2} items={[
              { key: 'id', label: '任务', children: <Typography.Text code>{detail.task.id}</Typography.Text> },
              { key: 'doc', label: '文档', children: <Typography.Text code>{detail.task.document_id}</Typography.Text> },
              { key: 'status', label: '状态', children: <StatusTag status={detail.task.status} /> },
              { key: 'stage', label: '阶段', children: <Tag>{detail.task.stage}</Tag> },
              { key: 'attempts', label: '尝试次数', children: detail.task.attempts },
              { key: 'error', label: '错误码', children: detail.task.error_code ? <Typography.Text type="danger">{detail.task.error_code}</Typography.Text> : '—' },
              { key: 'created', label: '创建时间', children: <RelativeTime value={detail.task.created_at} /> },
              { key: 'updated', label: '更新时间', children: <RelativeTime value={detail.task.updated_at} /> },
            ]} />

            <Divider orientation="left" plain>阶段进度</Divider>
            {detail.document?.stages?.length ? (
              <Steps
                direction="vertical"
                size="small"
                items={detail.document.stages.map((stage: Stage) => ({
                  title: stage.name,
                  description: stage.detail || stage.status,
                  status: stepStatus(stage.status),
                }))}
              />
            ) : (
              <Empty description="该任务暂无文档阶段信息" />
            )}

            <Divider orientation="left" plain>重试历史</Divider>
            <Table<AuditEvent>
              rowKey="id"
              size="small"
              pagination={false}
              dataSource={detail.history ?? []}
              locale={{ emptyText: '尚无重试记录' }}
              columns={[
                { title: '时间', dataIndex: 'created_at', width: 110, render: (value: string) => <RelativeTime value={value} /> },
                { title: '操作人', dataIndex: 'actor', width: 120 },
                { title: '动作', dataIndex: 'action', width: 120 },
                { title: '说明', dataIndex: 'detail' },
              ]}
            />

            <Space style={{ marginTop: 16 }}>
              {canRetry && ['failed', 'dead'].includes(detail.task.status) && (
                <Button
                  type="primary"
                  icon={<SyncOutlined />}
                  loading={retryMutation.isPending}
                  onClick={() => retryMutation.mutate(detail.task.id)}
                >
                  重新排队
                </Button>
              )}
            </Space>
          </>
        ) : null}
      </Drawer>
    </div>
  );
}
