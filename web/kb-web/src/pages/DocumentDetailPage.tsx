import { lazy, Suspense, useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  App,
  Button,
  Card,
  Col,
  Descriptions,
  List,
  Pagination,
  Row,
  Space,
  Spin,
  Steps,
  Tag,
  Typography,
} from 'antd';
import { ArrowLeftOutlined, DeleteOutlined, DownloadOutlined, ReloadOutlined, SyncOutlined } from '@ant-design/icons';
import CollabPanel from '../components/CollabPanel';
import {
  ErrorState,
  FileTypeIcon,
  PageHeader,
  RelativeTime,
  SectionCard,
  StatusTag,
  formatBytes,
  formatDate,
  mimeLabel,
  useApi,
  useChunks,
  useDocument,
  useDocumentVersions,
  usePrincipal,
  useTenant,
} from '@edu-kb/shared';

const DocumentPreview = lazy(() => import('@edu-kb/shared/preview'));

type StepStatus = 'wait' | 'process' | 'finish' | 'error';

function stepStatus(status: string): StepStatus {
  if (status === 'done') return 'finish';
  if (status === 'running') return 'process';
  if (status === 'failed') return 'error';
  return 'wait';
}

export default function DocumentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { tenantId } = useTenant();
  const { roles } = usePrincipal();
  const api = useApi();
  const queryClient = useQueryClient();
  const { message, modal } = App.useApp();
  const [page, setPage] = useState(1);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const targetSeq = Number(searchParams.get('chunk') ?? '') || 0;
  const [anchorScrolled, setAnchorScrolled] = useState(false);

  const documentQuery = useDocument(id, tenantId);
  const chunksQuery = useChunks(id, page, 10, tenantId);
  const versionsQuery = useDocumentVersions(id, tenantId);

  useEffect(() => {
    setPage(targetSeq > 0 ? Math.max(1, Math.floor((targetSeq - 1) / 10) + 1) : 1);
    setAnchorScrolled(false);
  }, [id, targetSeq]);

  useEffect(() => {
    if (!targetSeq || anchorScrolled || !chunksQuery.data) return;
    const element = document.getElementById(`chunk-${targetSeq}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setAnchorScrolled(true);
    }
  }, [anchorScrolled, chunksQuery.data, targetSeq]);

  useEffect(() => {
    const doc = documentQuery.data?.document;
    if (!doc || !['ready', 'parsing', 'uploaded'].includes(doc.status)) {
      setPreviewUrl(null);
      return;
    }
    let cancelled = false;
    api
      .getDocumentDownload(doc.id, tenantId)
      .then((ticket) => {
        if (!cancelled) setPreviewUrl(ticket.url);
      })
      .catch(() => {
        if (!cancelled) setPreviewUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [documentQuery.data?.document?.id, documentQuery.data?.document?.status, api, tenantId]);

  const canWrite = roles.some((role) =>
    ['platform-admin', 'tenant-admin', 'content-admin', 'teacher'].includes(role),
  );
  const canDelete = roles.some((role) => ['platform-admin', 'tenant-admin', 'content-admin'].includes(role));

  const versionMutation = useMutation({
    mutationFn: () => api.createVersion(id as string, tenantId),
    onSuccess: () => {
      message.success('已创建新版本并重新排队摄取');
      void queryClient.invalidateQueries({ queryKey: ['document', id, tenantId] });
      void queryClient.invalidateQueries({ queryKey: ['documents'] });
      void queryClient.invalidateQueries({ queryKey: ['stats'] });
    },
    onError: (error) => message.error((error as Error).message),
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.deleteDocument(id as string, tenantId),
    onSuccess: () => {
      message.success('文档已删除');
      void queryClient.invalidateQueries({ queryKey: ['documents'] });
      void queryClient.invalidateQueries({ queryKey: ['stats'] });
      navigate('/documents');
    },
    onError: (error) => message.error((error as Error).message),
  });

  if (documentQuery.isLoading) {
    return (
      <div className="full-page-center" style={{ minHeight: 400 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (documentQuery.isError || !documentQuery.data) {
    return <ErrorState error={documentQuery.error} onRetry={() => void documentQuery.refetch()} />;
  }

  const { document: doc, stages } = documentQuery.data;
  const chunks = chunksQuery.data?.items ?? [];

  const confirmDelete = () => {
    modal.confirm({
      title: '删除文档？',
      content: `将软删除「${doc.title}」，并从检索结果中移除。`,
      okText: '删除',
      okButtonProps: { danger: true },
      onOk: () => deleteMutation.mutateAsync(),
    });
  };

  return (
    <div>
      <PageHeader
        title={
          <Space size="middle">
            <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate('/documents')} aria-label="返回文档库" />
            <FileTypeIcon mime={doc.mime} size={24} />
            <span>{doc.title}</span>
          </Space>
        }
        subtitle={`${doc.id} · v${doc.version} · ${mimeLabel(doc.mime)}`}
        extra={
          <Space wrap>
            <StatusTag status={doc.status} />
            <Button icon={<ReloadOutlined />} onClick={() => void documentQuery.refetch()}>
              刷新
            </Button>
            <Button
              icon={<DownloadOutlined />}
              onClick={async () => {
                try {
                  const ticket = await api.getDocumentDownload(doc.id, tenantId);
                  window.open(ticket.url, '_blank', 'noopener,noreferrer');
                } catch (error) {
                  message.error((error as Error).message);
                }
              }}
            >
              下载原文
            </Button>
            {canWrite ? (
              <Button icon={<SyncOutlined />} loading={versionMutation.isPending} onClick={() => versionMutation.mutate()}>
                新版本
              </Button>
            ) : null}
            {canDelete ? (
              <Button danger icon={<DeleteOutlined />} onClick={confirmDelete}>
                删除
              </Button>
            ) : null}
          </Space>
        }
      />

      {doc.status === 'failed' ? (
        <Alert
          className="mock-banner"
          type="error"
          showIcon
          message={`摄取失败：${doc.error_code ?? '未知错误'}`}
          description="可创建新版本重新排队；失败任务会保留在管理后台的任务列表中。"
          action={
            canWrite ? (
              <Button size="small" onClick={() => versionMutation.mutate()}>
                重试
              </Button>
            ) : undefined
          }
        />
      ) : null}

      {doc.status === 'parsing' ? (
        <Alert
          className="mock-banner"
          type="info"
          showIcon
          message="文档正在摄取"
          description="解析、分块、向量化与索引写入依次进行；完成后即可在检索与问答中命中。"
        />
      ) : null}

      <Card bordered={false} style={{ marginBottom: 16 }}>
        <Descriptions column={{ xs: 1, sm: 2, lg: 3 }} size="small">
          <Descriptions.Item label="文档 ID">{doc.id}</Descriptions.Item>
          <Descriptions.Item label="MIME">{doc.mime}</Descriptions.Item>
          <Descriptions.Item label="大小">{formatBytes(doc.size)}</Descriptions.Item>
          <Descriptions.Item label="版本">v{doc.version}</Descriptions.Item>
          <Descriptions.Item label="Chunks">{doc.chunk_count}</Descriptions.Item>
          <Descriptions.Item label="所有者">{doc.owner}</Descriptions.Item>
          <Descriptions.Item label="创建时间">{formatDate(doc.created_at)}</Descriptions.Item>
          <Descriptions.Item label="更新时间">{formatDate(doc.updated_at)}</Descriptions.Item>
          <Descriptions.Item label="标签">
            <Space wrap>{doc.tags.length > 0 ? doc.tags.map((tag) => <Tag key={tag}>{tag}</Tag>) : '-'}</Space>
          </Descriptions.Item>
        </Descriptions>
      </Card>

      {doc.status !== 'pending_upload' && doc.status !== 'failed' ? (
        <SectionCard title="原文预览" extra={<Tag>{doc.mime}</Tag>} bodyPadding={12}>
          {previewUrl ? (
            <Suspense fallback={<div className="document-preview-loading"><Spin /></div>}>
              <DocumentPreview url={previewUrl} mime={doc.mime} title={doc.title} />
            </Suspense>
          ) : (
            <Alert type="info" showIcon message="正在生成原文预览链接…" />
          )}
        </SectionCard>
      ) : null}

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={15}>
          <SectionCard
            title="Chunk 预览"
            extra={<Tag>{documentQuery.data.chunks.length} 个 chunk</Tag>}
          >
            <List
              loading={chunksQuery.isFetching}
              dataSource={chunks}
              locale={{ emptyText: '暂无 chunk（文档可能尚未完成摄取）' }}
              renderItem={(chunk) => (
                <List.Item
                  id={`chunk-${chunk.seq}`}
                  className={targetSeq === chunk.seq ? 'chunk-highlight' : undefined}
                >
                  <div style={{ width: '100%' }}>
                    <Space size="small" wrap>
                      <Tag color="blue">#{chunk.seq}</Tag>
                      <Tag>第 {chunk.page} 页</Tag>
                      <Typography.Text type="secondary">{chunk.tokens} tokens</Typography.Text>
                    </Space>
                    <Typography.Paragraph style={{ marginTop: 8, marginBottom: 0, lineHeight: 1.75 }}>
                      {chunk.text}
                    </Typography.Paragraph>
                  </div>
                </List.Item>
              )}
            />
            {chunksQuery.data && chunksQuery.data.total > 10 ? (
              <Pagination
                style={{ marginTop: 16, textAlign: 'right' }}
                current={page}
                pageSize={10}
                total={chunksQuery.data.total}
                showSizeChanger={false}
                onChange={setPage}
              />
            ) : null}
          </SectionCard>
        </Col>

        <Col xs={24} lg={9}>
          <SectionCard title="版本历史">
            <List
              loading={versionsQuery.isFetching}
              dataSource={versionsQuery.data?.items ?? []}
              locale={{ emptyText: '暂无版本记录' }}
              renderItem={(version) => (
                <List.Item>
                  <Space wrap size="small">
                    <Tag color="blue">v{version.version}</Tag>
                    <Tag>{version.status}</Tag>
                    <span>{formatBytes(version.size)}</span>
                    <Typography.Text code>{version.sha256 ? version.sha256.slice(0, 16) : '未计算'}</Typography.Text>
                    <RelativeTime value={version.created_at} />
                  </Space>
                </List.Item>
              )}
            />
          </SectionCard>

          <SectionCard title="摄取阶段">
            <Steps
              direction="vertical"
              size="small"
              items={stages.map((stage) => ({
                title: stage.name,
                status: stepStatus(stage.status),
                description: (
                  <div>
                    {stage.detail ? <div>{stage.detail}</div> : null}
                    <Typography.Text type="secondary">
                      <RelativeTime value={stage.finished_at ?? stage.started_at} />
                    </Typography.Text>
                  </div>
                ),
              }))}
            />
          </SectionCard>
        </Col>
      </Row>

      <div style={{ marginTop: 16 }}>
        <CollabPanel
          documentId={doc.id}
          tenantId={tenantId}
          versions={versionsQuery.data?.items ?? []}
          canManage={canDelete}
        />
      </div>
    </div>
  );
}
