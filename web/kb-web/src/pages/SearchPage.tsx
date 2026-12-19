import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Card, Drawer, Empty, Input, Select, Space, Spin, Tag, Typography } from 'antd';
import { FileSearchOutlined, SearchOutlined } from '@ant-design/icons';
import {
  ErrorState,
  Highlight,
  PageHeader,
  SectionCard,
  formatNumber,
  scorePercent,
  useDocumentFacets,
  useDocuments,
  useSearch,
  useTenant,
} from '@edu-kb/shared';
import type { SearchHit } from '@edu-kb/shared';

const MIME_OPTIONS = [
  { value: 'pdf', label: 'PDF' },
  { value: 'word', label: 'Word' },
  { value: 'sheet', label: 'Excel' },
  { value: 'presentation', label: 'PPT' },
  { value: 'markdown', label: 'Markdown' },
  { value: 'text', label: 'Text' },
  { value: 'image', label: 'Image' },
];

const SUGGESTIONS = ['混合检索', '多租户隔离', 'RAG 引用', '文档摄取'];

export default function SearchPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { tenantId } = useTenant();
  const [input, setInput] = useState(searchParams.get('q') ?? '');
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [mime, setMime] = useState('');
  const [docId, setDocId] = useState('');
  const [tag, setTag] = useState('');
  const [selected, setSelected] = useState<SearchHit | null>(null);

  useEffect(() => {
    const q = searchParams.get('q') ?? '';
    setInput(q);
    setQuery(q);
  }, [searchParams]);

  const filters = useMemo(() => {
    const value: Record<string, unknown> = {};
    if (mime) value.mime = mime;
    if (docId) value.document_id = docId;
    if (tag) value.tag = tag;
    return value;
  }, [mime, docId, tag]);

  const searchQuery = useSearch(query, tenantId, filters);
  const docsQuery = useDocuments({ page_size: 50, tenant_id: tenantId });
  const facetsQuery = useDocumentFacets(tenantId);

  const submit = (value?: string) => {
    const q = (value ?? input).trim();
    setQuery(q);
    const next = new URLSearchParams(searchParams);
    if (q) next.set('q', q);
    else next.delete('q');
    setSearchParams(next, { replace: true });
  };

  return (
    <div>
      <PageHeader
        title="知识检索"
        subtitle="向量 + BM25 + RRF 混合检索（本地等价）"
        extra={<Tag color="blue">R1 实时链路</Tag>}
      />

      <Card bordered={false} style={{ marginBottom: 16 }}>
        <Space.Compact style={{ width: '100%' }}>
          <Input
            size="large"
            prefix={<SearchOutlined />}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onPressEnter={() => submit()}
            placeholder="输入问题或关键词，例如：混合检索怎么设计？"
            allowClear
          />
          <Button type="primary" size="large" onClick={() => submit()}>
            检索
          </Button>
        </Space.Compact>

        <Space wrap style={{ marginTop: 12 }}>
          <Select
            value={mime || undefined}
            placeholder="全部类型"
            allowClear
            options={MIME_OPTIONS}
            style={{ width: 140 }}
            onChange={(value) => setMime(value ?? '')}
          />
          <Select
            value={docId || undefined}
            placeholder="全部文档"
            allowClear
            showSearch
            optionFilterProp="label"
            loading={docsQuery.isLoading}
            options={(docsQuery.data?.items ?? []).map((doc) => ({ value: doc.id, label: doc.title }))}
            style={{ minWidth: 260 }}
            onChange={(value) => setDocId(value ?? '')}
          />
          {mime || docId || tag ? (
            <Button
              type="link"
              onClick={() => {
                setMime('');
                setDocId('');
                setTag('');
              }}
            >
              清除过滤
            </Button>
          ) : null}
        </Space>

        {facetsQuery.data ? (
          <div className="search-facets">
            <div className="search-facet-row">
              <span className="search-facet-label">类型</span>
              <Space wrap size={6}>
                {facetsQuery.data.mime.map((item) => (
                  <Tag.CheckableTag
                    key={item.key}
                    checked={mime === item.key}
                    onChange={(checked) => setMime(checked ? item.key : '')}
                  >
                    {item.label} · {item.count}
                  </Tag.CheckableTag>
                ))}
              </Space>
            </div>
            {facetsQuery.data.tags.length > 0 ? (
              <div className="search-facet-row">
                <span className="search-facet-label">标签</span>
                <Space wrap size={6}>
                  {facetsQuery.data.tags.map((item) => (
                    <Tag.CheckableTag
                      key={item.key}
                      checked={tag === item.key}
                      onChange={(checked) => setTag(checked ? item.key : '')}
                    >
                      #{item.label} · {item.count}
                    </Tag.CheckableTag>
                  ))}
                </Space>
              </div>
            ) : null}
          </div>
        ) : null}
      </Card>

      {!query ? (
        <Card bordered={false}>
          <Empty
            image={<FileSearchOutlined style={{ fontSize: 56, color: '#1677ff' }} />}
            description={
              <Space direction="vertical" size="small">
                <Typography.Text strong>输入问题开始检索</Typography.Text>
                <Typography.Text type="secondary">
                  检索结果会显示文档、页码、chunk 序号与相关性分数，并支持打开原文。
                </Typography.Text>
              </Space>
            }
          >
            <Space wrap>
              {SUGGESTIONS.map((suggestion) => (
                <Button
                  key={suggestion}
                  onClick={() => {
                    setInput(suggestion);
                    submit(suggestion);
                  }}
                >
                  {suggestion}
                </Button>
              ))}
            </Space>
          </Empty>
        </Card>
      ) : searchQuery.isLoading ? (
        <div className="full-page-center" style={{ minHeight: 320 }}>
          <Spin size="large" />
        </div>
      ) : searchQuery.isError ? (
        <ErrorState error={searchQuery.error} onRetry={() => void searchQuery.refetch()} />
      ) : (
        <SectionCard
          title={
            <Space wrap>
              <span>检索结果</span>
              <Typography.Text type="secondary">
                共 {formatNumber(searchQuery.data?.total ?? 0)} 条 · {searchQuery.data?.took_ms ?? 0} ms
              </Typography.Text>
            </Space>
          }
          extra={<Tag color="blue">{query}</Tag>}
        >
          {searchQuery.data && searchQuery.data.hits.length > 0 ? (
            searchQuery.data.hits.map((hit) => (
              <div
                key={hit.chunk_id}
                className="search-hit"
                role="button"
                tabIndex={0}
                onClick={() => setSelected(hit)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') setSelected(hit);
                }}
              >
                <div className="search-hit-head">
                  <div className="search-hit-title">
                    <Tag color="blue">{hit.document_title}</Tag>
                  </div>
                  <Tag color={hit.score >= 0.8 ? 'green' : 'gold'}>{scorePercent(hit.score)}</Tag>
                </div>
                <div className="search-hit-text">
                  <Highlight text={hit.text} query={query} />
                </div>
                <div className="search-hit-meta">
                  <span>第 {hit.page} 页</span>
                  <span>chunk #{hit.seq}</span>
                  {hit.vector_score !== undefined ? <span>向量 {hit.vector_score.toFixed(3)}</span> : null}
                  {hit.bm25_score !== undefined ? <span>BM25 {hit.bm25_score.toFixed(3)}</span> : null}
                  <span>{hit.chunk_id}</span>
                  <span>{hit.document_id}</span>
                </div>
              </div>
            ))
          ) : (
            <Empty description="没有找到相关 chunk，试试更具体的关键词或补充文档。" />
          )}
        </SectionCard>
      )}

      <Drawer title="引用原文" open={Boolean(selected)} onClose={() => setSelected(null)} width={520}>
        {selected ? (
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <Space wrap>
              <Tag color="blue">{selected.document_title}</Tag>
              <Tag>第 {selected.page} 页</Tag>
              <Tag>chunk #{selected.seq}</Tag>
              <Tag color="green">score {scorePercent(selected.score)}</Tag>
            </Space>
            <Typography.Paragraph style={{ lineHeight: 1.85 }}>{selected.text}</Typography.Paragraph>
            <Space wrap>
              <Button type="primary" onClick={() => navigate(`/documents/${selected.document_id}?chunk=${selected.seq}`)}>
                定位到 chunk
              </Button>
              <Button onClick={() => navigate(`/documents/${selected.document_id}`)}>打开文档详情</Button>
            </Space>
          </Space>
        ) : null}
      </Drawer>
    </div>
  );
}
