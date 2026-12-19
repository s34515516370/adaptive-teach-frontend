import { useState } from 'react';
import {
  Button,
  Descriptions,
  Drawer,
  Empty,
  Input,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  App,
  type TableColumnsType,
} from 'antd';
import { DownloadOutlined, FileSearchOutlined, ReloadOutlined } from '@ant-design/icons';
import {
  ErrorState,
  PageHeader,
  RelativeTime,
  StatusTag,
  useApi,
  useChunks,
  useDocument,
  useDocumentVersions,
  useDocuments,
  useTenant,
} from '@edu-kb/shared';
import type { KbDocument } from '@edu-kb/shared';

const statusOptions = [
  { value: '', label: '全部状态' },
  { value: 'ready', label: '就绪' },
  { value: 'parsing', label: '解析中' },
  { value: 'failed', label: '失败' },
  { value: 'pending_upload', label: '待上传' },
];

const mimeOptions = [
  { value: '', label: '全部类型' },
  { value: 'pdf', label: 'PDF' },
  { value: 'wordprocessingml', label: 'DOCX' },
  { value: 'spreadsheetml', label: 'XLSX' },
  { value: 'presentationml', label: 'PPTX' },
  { value: 'markdown', label: 'Markdown' },
  { value: 'text/plain', label: 'TXT' },
  { value: 'image/', label: '图片' },
];

function formatBytes(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = n;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
}

export default function AdminDocumentsPage() {
  const api = useApi();
  const { message } = App.useApp();
  const { tenantId } = useTenant();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [mime, setMime] = useState('');
  const [selected, setSelected] = useState<string | undefined>();

  const docsQuery = useDocuments({
    page,
    page_size: pageSize,
    q: query.trim() || undefined,
    status: status || undefined,
    mime: mime || undefined,
    tenant_id: tenantId || undefined,
  });
  const detailQuery = useDocument(selected, tenantId || undefined);
  const versionsQuery = useDocumentVersions(selected, tenantId || undefined);
  const chunksQuery = useChunks(selected, 1, 20, tenantId || undefined);

  const openDownload = async (id: string) => {
    try {
      const ticket = await api.getDocumentDownload(id, tenantId || undefined);
      window.open(ticket.url, '_blank', 'noopener');
    } catch (error) {
      message.error((error as Error).message);
    }
  };

  const columns: TableColumnsType<KbDocument> = [
    {
      title: '文档',
      dataIndex: 'title',
      ellipsis: true,
      render: (value: string, doc) => (
        <Space direction="vertical" size={0}>
          <Typography.Link onClick={() => setSelected(doc.id)}>{value}</Typography.Link>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {doc.id}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (value: string) => <StatusTag status={value} />,
    },
    {
      title: '类型',
      dataIndex: 'mime',
      width: 150,
      ellipsis: true,
      render: (value: string) => <Tag>{value || '—'}</Tag>,
    },
    {
      title: '大小',
      dataIndex: 'size',
      width: 90,
      align: 'right',
      render: (value: number) => formatBytes(value),
    },
    { title: '版本', dataIndex: 'version', width: 70, align: 'right' },
    { title: '分块', dataIndex: 'chunk_count', width: 70, align: 'right' },
    {
      title: '上传时间',
      dataIndex: 'uploaded_at',
      width: 140,
      render: (value?: string) => (value ? <RelativeTime value={value} /> : '—'),
    },
    {
      title: '操作',
      key: 'actions',
      width: 120,
      render: (_, doc) => (
        <Space size={0}>
          <Button type="link" size="small" icon={<FileSearchOutlined />} onClick={() => setSelected(doc.id)}>
            详情
          </Button>
          <Button type="link" size="small" icon={<DownloadOutlined />} onClick={() => void openDownload(doc.id)}>
            下载
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="文档与版本"
        subtitle="管理员视角查看租户文档、版本、分块与摄取状态；数据来自 catalog-go。"
        extra={
          <Space>
            <Input.Search
              allowClear
              placeholder="按标题或 ID 搜索"
              style={{ width: 240 }}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
            />
            <Select
              style={{ width: 130 }}
              value={status}
              options={statusOptions}
              onChange={(value) => {
                setStatus(value);
                setPage(1);
              }}
            />
            <Select
              style={{ width: 150 }}
              value={mime}
              options={mimeOptions}
              onChange={(value) => {
                setMime(value);
                setPage(1);
              }}
            />
            <Button icon={<ReloadOutlined />} onClick={() => void docsQuery.refetch()} loading={docsQuery.isFetching}>
              刷新
            </Button>
          </Space>
        }
      />
      {docsQuery.isError ? (
        <ErrorState error={docsQuery.error as Error} onRetry={() => void docsQuery.refetch()} />
      ) : (
        <Table
          rowKey="id"
          size="middle"
          loading={docsQuery.isLoading}
          columns={columns}
          dataSource={docsQuery.data?.items ?? []}
          pagination={{
            current: page,
            pageSize,
            total: docsQuery.data?.total ?? 0,
            showSizeChanger: true,
            showTotal: (total) => `共 ${total} 份文档`,
            onChange: (nextPage, nextSize) => {
              setPage(nextPage);
              setPageSize(nextSize);
            },
          }}
        />
      )}

      <Drawer
        title={detailQuery.data?.document.title ?? '文档详情'}
        width={720}
        open={Boolean(selected)}
        onClose={() => setSelected(undefined)}
      >
        {detailQuery.isError ? (
          <ErrorState error={detailQuery.error as Error} onRetry={() => void detailQuery.refetch()} />
        ) : detailQuery.data ? (
          <>
            <Descriptions size="small" column={2} bordered>
              <Descriptions.Item label="文档 ID">{detailQuery.data.document.id}</Descriptions.Item>
              <Descriptions.Item label="状态">
                <StatusTag status={detailQuery.data.document.status} />
              </Descriptions.Item>
              <Descriptions.Item label="标题">{detailQuery.data.document.title}</Descriptions.Item>
              <Descriptions.Item label="MIME">{detailQuery.data.document.mime || '—'}</Descriptions.Item>
              <Descriptions.Item label="大小">{formatBytes(detailQuery.data.document.size)}</Descriptions.Item>
              <Descriptions.Item label="分块数">{detailQuery.data.document.chunk_count}</Descriptions.Item>
              <Descriptions.Item label="所有者">{detailQuery.data.document.owner || '—'}</Descriptions.Item>
              <Descriptions.Item label="标签">
                {detailQuery.data.document.tags.length
                  ? detailQuery.data.document.tags.map((tag) => <Tag key={tag}>{tag}</Tag>)
                  : '—'}
              </Descriptions.Item>
            </Descriptions>

            <Typography.Title level={5} style={{ marginTop: 24 }}>
              版本历史
            </Typography.Title>
            <Table
              rowKey={(row) => `${row.document_id}-${row.version}`}
              size="small"
              pagination={false}
              loading={versionsQuery.isLoading}
              dataSource={versionsQuery.data?.items ?? []}
              columns={[
                { title: '版本', dataIndex: 'version', width: 70 },
                { title: '状态', dataIndex: 'status', width: 100, render: (v: string) => <StatusTag status={v} /> },
                { title: '大小', dataIndex: 'size', width: 90, render: (v: number) => formatBytes(v) },
                {
                  title: 'SHA-256',
                  dataIndex: 'sha256',
                  ellipsis: true,
                  render: (v: string) => (
                    <Typography.Text code>{v ? `${v.slice(0, 16)}…` : '未校验'}</Typography.Text>
                  ),
                },
                {
                  title: '创建时间',
                  dataIndex: 'created_at',
                  width: 140,
                  render: (v: string) => <RelativeTime value={v} />,
                },
              ]}
            />

            <Typography.Title level={5} style={{ marginTop: 24 }}>
              分块预览（前 20）
            </Typography.Title>
            {chunksQuery.data?.items?.length ? (
              <Space direction="vertical" style={{ width: '100%' }} size={8}>
                {chunksQuery.data.items.map((chunk) => (
                  <div key={chunk.id} className="admin-chunk-card">
                    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                      #{chunk.seq} · 第 {chunk.page || 1} 页 · {chunk.tokens} tokens
                    </Typography.Text>
                    <Typography.Paragraph ellipsis={{ rows: 4 }} style={{ marginBottom: 0 }}>
                      {chunk.text}
                    </Typography.Paragraph>
                  </div>
                ))}
              </Space>
            ) : (
              <Empty description="暂无分块" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            )}
          </>
        ) : (
          <Empty description="加载中" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        )}
      </Drawer>
    </>
  );
}
