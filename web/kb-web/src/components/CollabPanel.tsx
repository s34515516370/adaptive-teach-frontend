import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  App,
  Button,
  Input,
  List,
  Popconfirm,
  Select,
  Space,
  Spin,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import { DeleteOutlined, EditOutlined, LinkOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import {
  SectionCard,
  useApi,
  useComments,
  useDocumentACL,
  useShareLinks,
} from '@edu-kb/shared';
import type { DocumentVersion, DiffLine } from '@edu-kb/shared';

const GATEWAY_URL = import.meta.env.VITE_GATEWAY_URL ?? 'http://localhost:8080';

export default function CollabPanel({
  documentId,
  tenantId,
  versions,
  canManage,
}: {
  documentId: string;
  tenantId?: string;
  versions: DocumentVersion[];
  canManage: boolean;
}) {
  const api = useApi();
  const queryClient = useQueryClient();
  const { message } = App.useApp();
  const commentsQuery = useComments(documentId, tenantId);
  const aclQuery = useDocumentACL(documentId, tenantId);
  const linksQuery = useShareLinks(documentId, tenantId);

  const [commentBody, setCommentBody] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editBody, setEditBody] = useState('');
  const [aclType, setAclType] = useState<'role' | 'user' | 'tenant'>('role');
  const [aclSubject, setAclSubject] = useState('teacher');
  const [aclPermission, setAclPermission] = useState('read');
  const [expiresHours, setExpiresHours] = useState(72);
  const [maxUses, setMaxUses] = useState(0);
  const [fromVersion, setFromVersion] = useState<number | undefined>();
  const [toVersion, setToVersion] = useState<number | undefined>();
  const [diff, setDiff] = useState<{ from: number; to: number; lines: DiffLine[]; added: number; removed: number } | null>(null);
  const [diffLoading, setDiffLoading] = useState(false);

  const versionOptions = useMemo(
    () => versions.map((version) => ({ value: version.version, label: `v${version.version} · ${version.status}` })),
    [versions],
  );
  const defaultFrom = versions.length > 1 ? versions[1].version : undefined;
  const defaultTo = versions.length > 0 ? versions[0].version : undefined;

  const refreshComments = () => void queryClient.invalidateQueries({ queryKey: ['comments', documentId, tenantId] });

  const addComment = async () => {
    if (!commentBody.trim()) {
      message.warning('评论内容不能为空');
      return;
    }
    try {
      await api.createComment(documentId, { body: commentBody.trim() }, tenantId);
      setCommentBody('');
      refreshComments();
      message.success('评论已添加');
    } catch (error) {
      message.error((error as Error).message);
    }
  };

  const resolveComment = async (commentId: string, status: 'open' | 'resolved') => {
    try {
      await api.updateComment(commentId, { status });
      refreshComments();
    } catch (error) {
      message.error((error as Error).message);
    }
  };

  const addReply = async (parentId: string) => {
    if (!replyBody.trim()) {
      message.warning('回复内容不能为空');
      return;
    }
    try {
      await api.createComment(documentId, { body: replyBody.trim(), parent_id: parentId }, tenantId);
      setReplyBody('');
      setReplyTo(null);
      refreshComments();
      message.success('回复已添加');
    } catch (error) {
      message.error((error as Error).message);
    }
  };

  const startEdit = (commentId: string, body: string) => {
    setEditingId(commentId);
    setEditBody(body);
  };

  const saveEdit = async (commentId: string) => {
    if (!editBody.trim()) {
      message.warning('评论内容不能为空');
      return;
    }
    try {
      await api.updateComment(commentId, { status: 'open', body: editBody.trim() });
      setEditingId(null);
      setEditBody('');
      refreshComments();
      message.success('评论已更新');
    } catch (error) {
      message.error((error as Error).message);
    }
  };

  const removeComment = async (commentId: string) => {
    try {
      await api.deleteComment(commentId);
      refreshComments();
      message.success('评论已删除（审计保留）');
    } catch (error) {
      message.error((error as Error).message);
    }
  };

  const loadDiff = async () => {
    const from = fromVersion ?? defaultFrom;
    const to = toVersion ?? defaultTo;
    if (!from || !to) {
      message.warning('至少需要两个版本');
      return;
    }
    setDiffLoading(true);
    try {
      const result = await api.documentDiff(documentId, from, to, tenantId);
      setDiff(result);
    } catch (error) {
      message.error((error as Error).message);
    } finally {
      setDiffLoading(false);
    }
  };

  const addAcl = async () => {
    if (!aclSubject.trim()) {
      message.warning('请填写角色或用户');
      return;
    }
    try {
      await api.upsertACL(documentId, { subject_type: aclType, subject: aclSubject.trim(), permission: aclPermission }, tenantId);
      void queryClient.invalidateQueries({ queryKey: ['acl', documentId, tenantId] });
      message.success('权限规则已保存');
    } catch (error) {
      message.error((error as Error).message);
    }
  };

  const createLink = async () => {
    try {
      const link = await api.createShareLink(documentId, { expires_hours: expiresHours, max_uses: maxUses }, tenantId);
      const url = `${GATEWAY_URL}/v1/share/${link.token}`;
      await navigator.clipboard.writeText(url).catch(() => undefined);
      void queryClient.invalidateQueries({ queryKey: ['share-links', documentId, tenantId] });
      message.success('外链已创建并复制到剪贴板');
    } catch (error) {
      message.error((error as Error).message);
    }
  };

  return (
    <SectionCard title="协作与外链" extra={<Tag color="blue">R1.1</Tag>}>
      <Tabs
        items={[
          {
            key: 'comments',
            label: `评论 ${commentsQuery.data?.total ?? 0}`,
            children: (
              <Space direction="vertical" size={12} style={{ width: '100%' }}>
                <Input.TextArea
                  value={commentBody}
                  onChange={(event) => setCommentBody(event.target.value)}
                  placeholder="写下批注、疑问或修改建议…"
                  autoSize={{ minRows: 2, maxRows: 5 }}
                  maxLength={4000}
                  showCount
                />
                <Space>
                  <Button type="primary" icon={<PlusOutlined />} onClick={addComment}>
                    发表评论
                  </Button>
                  <Button icon={<ReloadOutlined />} onClick={refreshComments}>
                    刷新
                  </Button>
                </Space>
                <List
                  loading={commentsQuery.isFetching}
                  dataSource={commentsQuery.data?.comments ?? []}
                  locale={{ emptyText: '还没有评论' }}
                  renderItem={(comment) => (
                    <List.Item
                      actions={[
                        <Button
                          key="reply"
                          size="small"
                          onClick={() => {
                            setReplyTo(replyTo === comment.id ? null : comment.id);
                            setReplyBody('');
                          }}
                        >
                          回复
                        </Button>,
                        <Button key="edit" size="small" icon={<EditOutlined />} onClick={() => startEdit(comment.id, comment.body)}>
                          编辑
                        </Button>,
                        <Popconfirm
                          key="delete"
                          title="删除这条评论？"
                          description="评论会从列表中移除，历史与审计仍保留。"
                          okText="删除"
                          cancelText="取消"
                          okButtonProps={{ danger: true }}
                          onConfirm={() => removeComment(comment.id)}
                        >
                          <Button size="small" danger icon={<DeleteOutlined />} aria-label="删除评论" />
                        </Popconfirm>,
                        comment.status === 'open' ? (
                          <Button key="resolve" size="small" onClick={() => resolveComment(comment.id, 'resolved')}>
                            解决
                          </Button>
                        ) : (
                          <Button key="reopen" size="small" onClick={() => resolveComment(comment.id, 'open')}>
                            重新打开
                          </Button>
                        ),
                      ]}
                    >
                      <List.Item.Meta
                        title={
                          <Space size={4} wrap>
                            <Typography.Text strong>{comment.author || '成员'}</Typography.Text>
                            <Tag color={comment.status === 'resolved' ? 'green' : 'gold'}>{comment.status}</Tag>
                            {comment.chunk_id ? <Tag>chunk {comment.chunk_id}</Tag> : null}
                            {comment.parent_id ? <Tag color="blue">回复</Tag> : null}
                          </Space>
                        }
                        description={
                          editingId === comment.id ? (
                            <Space direction="vertical" size={8} style={{ width: '100%' }}>
                              <Input.TextArea
                                value={editBody}
                                onChange={(event) => setEditBody(event.target.value)}
                                autoSize={{ minRows: 2, maxRows: 6 }}
                                maxLength={4000}
                              />
                              <Space>
                                <Button type="primary" size="small" onClick={() => saveEdit(comment.id)}>
                                  保存
                                </Button>
                                <Button size="small" onClick={() => setEditingId(null)}>
                                  取消
                                </Button>
                              </Space>
                            </Space>
                          ) : (
                            <div>
                              <Typography.Paragraph style={{ marginBottom: 4 }}>{comment.body}</Typography.Paragraph>
                              <Typography.Text type="secondary">{comment.created_at.slice(0, 19).replace('T', ' ')}</Typography.Text>
                              {replyTo === comment.id ? (
                                <div className="comment-reply-box">
                                  <Input.TextArea
                                    value={replyBody}
                                    onChange={(event) => setReplyBody(event.target.value)}
                                    placeholder={`回复 ${comment.author || '成员'}…`}
                                    autoSize={{ minRows: 2, maxRows: 4 }}
                                    maxLength={4000}
                                  />
                                  <Space>
                                    <Button type="primary" size="small" onClick={() => addReply(comment.id)}>
                                      发送回复
                                    </Button>
                                    <Button size="small" onClick={() => setReplyTo(null)}>
                                      取消
                                    </Button>
                                  </Space>
                                </div>
                              ) : null}
                            </div>
                          )
                        }
                      />
                    </List.Item>
                  )}
                />
              </Space>
            ),
          },
          {
            key: 'diff',
            label: '版本对比',
            children: (
              <Space direction="vertical" size={12} style={{ width: '100%' }}>
                {versions.length < 2 ? (
                  <Alert type="info" showIcon message="至少需要两个版本才能对比；可先上传新版本。" />
                ) : (
                  <>
                    <Space wrap>
                      <Select
                        style={{ width: 180 }}
                        placeholder={`源版本（默认 v${defaultFrom}）`}
                        options={versionOptions}
                        value={fromVersion}
                        onChange={setFromVersion}
                      />
                      <Typography.Text>→</Typography.Text>
                      <Select
                        style={{ width: 180 }}
                        placeholder={`目标版本（默认 v${defaultTo}）`}
                        options={versionOptions}
                        value={toVersion}
                        onChange={setToVersion}
                      />
                      <Button type="primary" loading={diffLoading} onClick={loadDiff}>
                        对比
                      </Button>
                    </Space>
                    {diffLoading ? <Spin /> : null}
                    {diff ? (
                      <div>
                        <Space style={{ marginBottom: 8 }}>
                          <Tag color="green">+{diff.added}</Tag>
                          <Tag color="red">-{diff.removed}</Tag>
                          <Typography.Text type="secondary">
                            对比 v{diff.from} → v{diff.to}
                          </Typography.Text>
                        </Space>
                        <div className="diff-view">
                          {diff.lines.map((line, index) => (
                            <div key={`${index}-${line.type}`} className={`diff-line diff-${line.type}`}>
                              <span className="diff-mark">{line.type === 'add' ? '+' : line.type === 'del' ? '-' : ' '}</span>
                              <span>{line.text || ' '}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </>
                )}
              </Space>
            ),
          },
          {
            key: 'acl',
            label: `权限 ${aclQuery.data?.total ?? 0}`,
            children: (
              <Space direction="vertical" size={12} style={{ width: '100%' }}>
                <Typography.Text type="secondary">
                  文档有权限规则时，只有匹配角色、用户或全租户的成员能在检索中看到它；没有规则时保持租户内可见。
                </Typography.Text>
                {canManage ? (
                  <Space wrap>
                    <Select
                      value={aclType}
                      style={{ width: 110 }}
                      options={[
                        { value: 'role', label: '角色' },
                        { value: 'user', label: '用户' },
                        { value: 'tenant', label: '全租户' },
                      ]}
                      onChange={setAclType}
                    />
                    <Input
                      value={aclSubject}
                      style={{ width: 180 }}
                      placeholder={aclType === 'tenant' ? tenantId : 'teacher / 用户名'}
                      onChange={(event) => setAclSubject(event.target.value)}
                      disabled={aclType === 'tenant'}
                    />
                    <Select
                      value={aclPermission}
                      style={{ width: 110 }}
                      options={[
                        { value: 'read', label: '可读' },
                        { value: 'write', label: '可写' },
                        { value: 'manage', label: '可管理' },
                      ]}
                      onChange={setAclPermission}
                    />
                    <Button type="primary" onClick={addAcl}>
                      添加
                    </Button>
                  </Space>
                ) : null}
                <List
                  loading={aclQuery.isFetching}
                  dataSource={aclQuery.data?.acl ?? []}
                  locale={{ emptyText: '未设置文档级权限（租户内可见）' }}
                  renderItem={(rule) => (
                    <List.Item
                      actions={
                        canManage
                          ? [
                              <Popconfirm
                                key="delete"
                                title="删除这条权限规则？"
                                onConfirm={async () => {
                                  try {
                                    await api.deleteACL(documentId, rule.id, tenantId);
                                    void queryClient.invalidateQueries({ queryKey: ['acl', documentId, tenantId] });
                                  } catch (error) {
                                    message.error((error as Error).message);
                                  }
                                }}
                              >
                                <Button size="small" danger icon={<DeleteOutlined />} />
                              </Popconfirm>,
                            ]
                          : undefined
                      }
                    >
                      <Space>
                        <Tag color="blue">{rule.subject_type}</Tag>
                        <Typography.Text code>{rule.subject}</Typography.Text>
                        <Tag>{rule.permission}</Tag>
                      </Space>
                    </List.Item>
                  )}
                />
              </Space>
            ),
          },
          {
            key: 'share',
            label: '外链',
            children: (
              <Space direction="vertical" size={12} style={{ width: '100%' }}>
                {canManage ? (
                  <Space wrap>
                    <Select
                      value={expiresHours}
                      style={{ width: 130 }}
                      options={[1, 24, 72, 168].map((hours) => ({ value: hours, label: `${hours} 小时` }))}
                      onChange={setExpiresHours}
                    />
                    <Select
                      value={maxUses}
                      style={{ width: 130 }}
                      options={[
                        { value: 0, label: '不限次数' },
                        { value: 1, label: '1 次' },
                        { value: 5, label: '5 次' },
                      ]}
                      onChange={setMaxUses}
                    />
                    <Button type="primary" icon={<LinkOutlined />} onClick={createLink}>
                      创建外链
                    </Button>
                  </Space>
                ) : null}
                <List
                  loading={linksQuery.isFetching}
                  dataSource={linksQuery.data?.links ?? []}
                  locale={{ emptyText: '还没有外链' }}
                  renderItem={(link) => (
                    <List.Item
                      actions={
                        canManage
                          ? [
                              <Button
                                key="revoke"
                                size="small"
                                danger
                                onClick={async () => {
                                  try {
                                    await api.revokeShareLink(documentId, link.id, tenantId);
                                    void queryClient.invalidateQueries({ queryKey: ['share-links', documentId, tenantId] });
                                  } catch (error) {
                                    message.error((error as Error).message);
                                  }
                                }}
                              >
                                撤销
                              </Button>,
                            ]
                          : undefined
                      }
                    >
                      <Space wrap>
                        <Typography.Text code>{link.token_prefix}…</Typography.Text>
                        <Tag>{link.used}/{link.max_uses === 0 ? '不限' : link.max_uses} 次</Tag>
                        <Typography.Text type="secondary">到期 {link.expires_at.slice(0, 19).replace('T', ' ')}</Typography.Text>
                        {link.revoked_at ? <Tag color="red">已撤销</Tag> : <Tag color="green">有效</Tag>}
                      </Space>
                    </List.Item>
                  )}
                />
              </Space>
            ),
          },
        ]}
      />
    </SectionCard>
  );
}
