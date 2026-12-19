import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  App,
  Button,
  Card,
  Input,
  Modal,
  Progress,
  Select,
  Space,
  Table,
  Tag,
  Upload,
  type TableColumnsType,
} from 'antd';
import type { UploadFile } from 'antd/es/upload/interface';
import { DeleteOutlined, InboxOutlined, ReloadOutlined, UploadOutlined } from '@ant-design/icons';
import {
  EmptyState,
  ErrorState,
  FileTypeIcon,
  PageHeader,
  RelativeTime,
  StatusTag,
  formatBytes,
  mimeLabel,
  useApi,
  useDocuments,
  usePrincipal,
  useTenant,
} from '@edu-kb/shared';
import type { KbDocument } from '@edu-kb/shared';

const STATUS_OPTIONS = [
  { value: 'ready', label: '已就绪' },
  { value: 'parsing', label: '解析中' },
  { value: 'pending_upload', label: '待上传' },
  { value: 'uploaded', label: '已上传' },
  { value: 'failed', label: '失败' },
];

const MIME_OPTIONS = [
  { value: 'pdf', label: 'PDF' },
  { value: 'word', label: 'Word' },
  { value: 'sheet', label: 'Excel' },
  { value: 'presentation', label: 'PPT' },
  { value: 'markdown', label: 'Markdown' },
];

export default function DocumentsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { message, modal } = App.useApp();
  const api = useApi();
  const queryClient = useQueryClient();
  const { tenantId } = useTenant();
  const { roles } = usePrincipal();

  const page = Number(searchParams.get('page') ?? '1') || 1;
  const pageSize = Number(searchParams.get('page_size') ?? '10') || 10;
  const status = searchParams.get('status') ?? '';
  const q = searchParams.get('q') ?? '';
  const mime = searchParams.get('mime') ?? '';

  const [uploadOpen, setUploadOpen] = useState(false);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [uploadProgress, setUploadProgress] = useState<{ name: string; percent: number } | null>(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

  const canWrite = roles.some((role) =>
    ['platform-admin', 'tenant-admin', 'content-admin', 'teacher'].includes(role),
  );
  const canDelete = roles.some((role) => ['platform-admin', 'tenant-admin', 'content-admin'].includes(role));

  const documentsQuery = useDocuments({
    page,
    page_size: pageSize,
    status: status || undefined,
    q: q || undefined,
    mime: mime || undefined,
    tenant_id: tenantId,
  });

  useEffect(() => {
    if (searchParams.get('upload') === '1') setUploadOpen(true);
  }, [searchParams]);

  const updateParams = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(patch)) {
      if (value === undefined || value === '') next.delete(key);
      else next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  };

  const closeUpload = () => {
    setUploadOpen(false);
    setFileList([]);
    setUploadProgress(null);
    const next = new URLSearchParams(searchParams);
    next.delete('upload');
    setSearchParams(next, { replace: true });
  };

  const uploadMutation = useMutation({
    mutationFn: async (files: UploadFile[]) => {
      for (const file of files) {
        const blob = (file.originFileObj ?? file) as File;
        // Register metadata first, then PUT the bytes straight to MinIO with
        // the presigned URL — the gateway never proxies the payload.
        const doc = await api.createDocument(
          {
            title: file.name,
            mime: file.type || 'application/octet-stream',
            size: file.size ?? 0,
          },
          tenantId,
        );
        // Files above 32 MiB use S3 multipart: presigned part URLs, ETag
        // collection, then an explicit complete/abort so retries are safe.
        if (blob.size > 32 * 1024 * 1024) {
          const session = await api.startMultipart(doc.id, tenantId);
          try {
            const total = Math.max(1, Math.ceil(blob.size / session.part_size));
            const parts: Array<{ part_number: number; etag: string }> = [];
            for (let number = 1; number <= total; number += 1) {
              const start = (number - 1) * session.part_size;
              const piece = blob.slice(start, Math.min(start + session.part_size, blob.size));
              const ticket = await api.createPartUrl(doc.id, session.upload_id, number, tenantId);
              const response = await fetch(ticket.url, { method: ticket.method, body: piece });
              if (!response.ok) {
                throw new Error(`分片 ${number}/${total} 上传失败（HTTP ${response.status}）`);
              }
              const etag = response.headers.get('ETag') ?? response.headers.get('etag');
              if (!etag) {
                throw new Error('分片响应缺少 ETag；请确认对象存储 CORS 已暴露 ETag');
              }
              parts.push({ part_number: number, etag });
              setUploadProgress({ name: file.name, percent: Math.round((number / total) * 100) });
            }
            await api.completeMultipart(doc.id, session.upload_id, parts, tenantId);
          } catch (error) {
            await api.abortMultipart(doc.id, session.upload_id, tenantId).catch(() => undefined);
            throw error;
          } finally {
            setUploadProgress(null);
          }
          continue;
        }
        const ticket = await api.createUploadUrl(doc.id, tenantId);
        const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
        const sha256 = Array.from(new Uint8Array(digest))
          .map((byte) => byte.toString(16).padStart(2, '0'))
          .join('');
        const response = await fetch(ticket.url, {
          method: ticket.method,
          headers: file.type ? { 'Content-Type': file.type } : undefined,
          body: blob,
        });
        if (!response.ok) {
          throw new Error(`对象上传失败（HTTP ${response.status}）`);
        }
        await api.completeUpload(doc.id, tenantId, sha256);
      }
    },
    onSuccess: () => {
      message.success('文件已上传，解析任务已排队');
      closeUpload();
      void queryClient.invalidateQueries({ queryKey: ['documents'] });
      void queryClient.invalidateQueries({ queryKey: ['stats'] });
    },
    onError: (error) => {
      message.error((error as Error).message);
      // The metadata row may already exist; refresh so its pending state is visible.
      void queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteDocument(id, tenantId),
    onSuccess: () => {
      message.success('文档已删除');
      void queryClient.invalidateQueries({ queryKey: ['documents'] });
      void queryClient.invalidateQueries({ queryKey: ['stats'] });
    },
    onError: (error) => message.error((error as Error).message),
  });

  const retryMutation = useMutation({
    mutationFn: (id: string) => api.createVersion(id, tenantId),
    onSuccess: () => {
      message.success('已创建新版本并重新排队');
      void queryClient.invalidateQueries({ queryKey: ['documents'] });
      void queryClient.invalidateQueries({ queryKey: ['stats'] });
    },
    onError: (error) => message.error((error as Error).message),
  });

  const confirmDelete = (doc: KbDocument) => {
    modal.confirm({
      title: '删除文档？',
      content: `将软删除「${doc.title}」，并从检索结果中移除。`,
      okText: '删除',
      okButtonProps: { danger: true },
      onOk: () => deleteMutation.mutateAsync(doc.id),
    });
  };

  const confirmBatchDelete = () => {
    modal.confirm({
      title: `删除选中的 ${selectedRowKeys.length} 个文档？`,
      content: '批量删除为软删除，可在审计日志中追溯。',
      okText: '删除',
      okButtonProps: { danger: true },
      onOk: async () => {
        for (const key of selectedRowKeys) {
          await api.deleteDocument(String(key), tenantId);
        }
        setSelectedRowKeys([]);
        message.success('已删除所选文档');
        void queryClient.invalidateQueries({ queryKey: ['documents'] });
        void queryClient.invalidateQueries({ queryKey: ['stats'] });
      },
    });
  };

  const columns: TableColumnsType<KbDocument> = [
    {
      title: '文档',
      dataIndex: 'title',
      key: 'title',
      width: 320,
      render: (_, doc) => (
        <div className="doc-title-cell">
          <FileTypeIcon mime={doc.mime} size={20} />
          <div style={{ minWidth: 0 }}>
            <div className="doc-title-main">{doc.title}</div>
            <div className="doc-title-sub">
              {doc.id} · v{doc.version}
            </div>
          </div>
        </div>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (value: string) => <StatusTag status={value} />,
    },
    {
      title: '类型',
      dataIndex: 'mime',
      key: 'mime',
      width: 90,
      render: (value: string) => <Tag>{mimeLabel(value)}</Tag>,
    },
    {
      title: 'Chunks',
      dataIndex: 'chunk_count',
      key: 'chunk_count',
      width: 90,
      align: 'right',
    },
    {
      title: '大小',
      dataIndex: 'size',
      key: 'size',
      width: 100,
      render: (value: number) => formatBytes(value),
    },
    {
      title: '所有者',
      dataIndex: 'owner',
      key: 'owner',
      width: 120,
      ellipsis: true,
    },
    {
      title: '更新时间',
      dataIndex: 'updated_at',
      key: 'updated_at',
      width: 130,
      render: (value: string) => <RelativeTime value={value} />,
    },
    {
      title: '操作',
      key: 'actions',
      width: 190,
      fixed: 'right',
      render: (_, doc) => (
        <Space size="small">
          <Button type="link" size="small" onClick={() => navigate(`/documents/${doc.id}`)}>
            详情
          </Button>
          {doc.status === 'failed' && canWrite ? (
            <Button type="link" size="small" onClick={() => retryMutation.mutate(doc.id)}>
              重试
            </Button>
          ) : null}
          {canDelete ? (
            <Button type="link" size="small" danger onClick={() => confirmDelete(doc)}>
              删除
            </Button>
          ) : null}
        </Space>
      ),
    },
  ];

  const header = (
    <PageHeader
      title="文档库"
      subtitle="上传、摄取、版本与索引状态"
      extra={
        <Space wrap>
          {canDelete && selectedRowKeys.length > 0 ? (
            <Button danger icon={<DeleteOutlined />} onClick={confirmBatchDelete}>
              批量删除 ({selectedRowKeys.length})
            </Button>
          ) : null}
          {canDelete ? (
            <Button icon={<DeleteOutlined />} onClick={() => navigate('/documents/trash')}>
              回收站
            </Button>
          ) : null}
          <Button icon={<ReloadOutlined />} onClick={() => void documentsQuery.refetch()}>
            刷新
          </Button>
          {canWrite ? (
            <Button type="primary" icon={<UploadOutlined />} onClick={() => setUploadOpen(true)}>
              上传文档
            </Button>
          ) : null}
        </Space>
      }
    />
  );

  return (
    <div>
      {header}

      <Card bordered={false} style={{ marginBottom: 16 }}>
        <Space wrap>
          <Input.Search
            key={q}
            defaultValue={q}
            placeholder="搜索文档标题或标签..."
            allowClear
            style={{ width: 280 }}
            onSearch={(value) => updateParams({ q: value.trim(), page: '1' })}
          />
          <Select
            value={status || undefined}
            placeholder="全部状态"
            allowClear
            options={STATUS_OPTIONS}
            style={{ width: 140 }}
            onChange={(value) => updateParams({ status: value ?? '', page: '1' })}
          />
          <Select
            value={mime || undefined}
            placeholder="全部类型"
            allowClear
            options={MIME_OPTIONS}
            style={{ width: 140 }}
            onChange={(value) => updateParams({ mime: value ?? '', page: '1' })}
          />
          <Tag color="green">catalog · MinIO</Tag>
        </Space>
      </Card>

      {documentsQuery.isError ? (
        <ErrorState error={documentsQuery.error} onRetry={() => void documentsQuery.refetch()} />
      ) : (
        <Card bordered={false} styles={{ body: { padding: 0 } }}>
          <Table<KbDocument>
            rowKey="id"
            columns={columns}
            dataSource={documentsQuery.data?.items ?? []}
            loading={documentsQuery.isFetching}
            scroll={{ x: 1050 }}
            rowSelection={
              canDelete
                ? {
                    selectedRowKeys,
                    onChange: setSelectedRowKeys,
                  }
                : undefined
            }
            pagination={{
              current: page,
              pageSize,
              total: documentsQuery.data?.total ?? 0,
              showSizeChanger: true,
              pageSizeOptions: ['10', '20', '50'],
              showTotal: (total) => `共 ${total} 条`,
              onChange: (nextPage, nextSize) =>
                updateParams({ page: String(nextPage), page_size: String(nextSize) }),
            }}
            locale={{
              emptyText: (
                <EmptyState description="暂无文档">
                  {canWrite ? (
                    <Button type="primary" icon={<UploadOutlined />} onClick={() => setUploadOpen(true)}>
                      上传第一个文档
                    </Button>
                  ) : null}
                </EmptyState>
              ),
            }}
          />
        </Card>
      )}

      <Modal
        title="上传文档"
        open={uploadOpen}
        onCancel={closeUpload}
        onOk={() => uploadMutation.mutate(fileList)}
        confirmLoading={uploadMutation.isPending}
        okText="开始摄取"
        okButtonProps={{ disabled: fileList.length === 0 }}
        destroyOnClose
      >
        <Alert
          className="mock-banner"
          type="info"
          showIcon
          message="对象存储预签名直传"
          description="文件直接写入 MinIO，网关不经手字节；大于 32 MB 自动切换分片上传（16 MB/片），失败会中止并清理未完成分片。"
        />
        <Upload.Dragger
          multiple
          beforeUpload={() => false}
          fileList={fileList}
          onChange={({ fileList: next }) => setFileList(next)}
          accept=".pdf,.docx,.xlsx,.pptx,.md,.markdown,.txt,.png,.jpg,.jpeg"
          disabled={uploadMutation.isPending}
        >
          <p className="ant-upload-drag-icon">
            <InboxOutlined />
          </p>
          <p className="ant-upload-text">点击或拖拽文件到此区域</p>
          <p className="ant-upload-hint">支持 PDF、DOCX、XLSX、PPTX、Markdown、TXT、图片 OCR；旧版 .doc/.xls/.ppt 请先另存为新格式；单文件大小受租户存储配额限制。</p>
        </Upload.Dragger>
        {uploadProgress ? (
          <div className="upload-progress">
            <Progress percent={uploadProgress.percent} size="small" status="active" />
            <span className="upload-progress-text">分片上传：{uploadProgress.name}</span>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
