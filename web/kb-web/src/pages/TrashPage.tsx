import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { App, Button, Input, Popconfirm, Space, Table, Tag, Typography } from 'antd';
import type { TableColumnsType } from 'antd';
import { ArrowLeftOutlined, DeleteOutlined, ReloadOutlined, UndoOutlined } from '@ant-design/icons';
import {
  EmptyState,
  FileTypeIcon,
  PageHeader,
  RelativeTime,
  formatBytes,
  mimeLabel,
  useApi,
  useTenant,
  useTrashDocuments,
} from '@edu-kb/shared';
import type { KbDocument } from '@edu-kb/shared';

export default function TrashPage() {
  const navigate = useNavigate();
  const api = useApi();
  const queryClient = useQueryClient();
  const { tenantId } = useTenant();
  const { message } = App.useApp();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const trashQuery = useTrashDocuments({ page, page_size: 20, q: q || undefined, tenant_id: tenantId });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['trash'] });
    void queryClient.invalidateQueries({ queryKey: ['documents'] });
    void queryClient.invalidateQueries({ queryKey: ['stats'] });
  };

  const restore = async (doc: KbDocument) => {
    try {
      await api.restoreDocument(doc.id, tenantId);
      message.success(`已恢复「${doc.title}」`);
      refresh();
    } catch (error) {
      message.error((error as Error).message);
    }
  };

  const purge = async (doc: KbDocument) => {
    try {
      await api.purgeDocument(doc.id, tenantId);
      message.success(`已彻底销毁「${doc.title}」`);
      refresh();
    } catch (error) {
      message.error((error as Error).message);
    }
  };

  const columns: TableColumnsType<KbDocument> = [
    {
      title: '文档',
      dataIndex: 'title',
      render: (_, doc) => (
        <Space>
          <FileTypeIcon mime={doc.mime} />
          <div>
            <Typography.Text strong>{doc.title}</Typography.Text>
            <div>
              <Typography.Text type="secondary">{mimeLabel(doc.mime)} · {formatBytes(doc.size)}</Typography.Text>
            </div>
          </div>
        </Space>
      ),
    },
    { title: '版本', dataIndex: 'version', width: 90, render: (value) => <Tag>v{value}</Tag> },
    {
      title: '删除时间',
      dataIndex: 'updated_at',
      width: 160,
      render: (value) => <RelativeTime value={value} />,
    },
    {
      title: '操作',
      width: 180,
      render: (_, doc) => (
        <Space>
          <Button size="small" icon={<UndoOutlined />} onClick={() => restore(doc)}>
            恢复
          </Button>
          <Popconfirm
            title="彻底销毁？"
            description="对象与 chunk 将不可恢复，操作写入审计。"
            okText="销毁"
            okButtonProps={{ danger: true }}
            onConfirm={() => purge(doc)}
          >
            <Button size="small" danger icon={<DeleteOutlined />}>
              销毁
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="回收站"
        subtitle="软删除文档可恢复；彻底销毁会清理对象与索引并写审计"
        extra={
          <Space>
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/documents')}>
              返回文档库
            </Button>
            <Button icon={<ReloadOutlined />} onClick={refresh} loading={trashQuery.isFetching}>
              刷新
            </Button>
          </Space>
        }
      />
      <Input.Search
        placeholder="搜索回收站中的文档"
        value={q}
        onChange={(event) => setQ(event.target.value)}
        onSearch={() => setPage(1)}
        style={{ width: 320, marginBottom: 16 }}
        allowClear
      />
      <Table<KbDocument>
        rowKey="id"
        columns={columns}
        dataSource={trashQuery.data?.items ?? []}
        loading={trashQuery.isLoading}
        locale={{ emptyText: <EmptyState description="回收站是空的" /> }}
        pagination={{
          current: page,
          pageSize: 20,
          total: trashQuery.data?.total ?? 0,
          onChange: setPage,
          showSizeChanger: false,
        }}
      />
    </div>
  );
}
