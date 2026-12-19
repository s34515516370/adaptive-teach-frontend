import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  App,
  Avatar,
  Button,
  Divider,
  Drawer,
  Empty,
  Input,
  InputNumber,
  Popover,
  Segmented,
  Select,
  Slider,
  Space,
  Spin,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import {
  CheckOutlined,
  CloseOutlined,
  CopyOutlined,
  DeleteOutlined,
  DislikeOutlined,
  EditOutlined,
  LikeOutlined,
  MessageOutlined,
  PlusOutlined,
  ReloadOutlined,
  RobotOutlined,
  SendOutlined,
  SettingOutlined,
  StopOutlined,
  UserOutlined,
} from '@ant-design/icons';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  PageHeader,
  RelativeTime,
  scorePercent,
  useApi,
  useDocuments,
  usePrincipal,
  useSession,
  useSessions,
  useTenant,
} from '@edu-kb/shared';
import type { ChatMessage, ChatSession, ChatStreamEvent, Citation } from '@edu-kb/shared';

const SUGGESTIONS = ['如何设计混合检索？', '多租户隔离需要在哪几层校验？', 'RAG 引用如何做到可追溯？'];

const STYLE_OPTIONS = [
  { label: '平衡', value: 'balanced' as const },
  { label: '简洁', value: 'concise' as const },
  { label: '详细', value: 'detailed' as const },
  { label: '教学', value: 'teaching' as const },
];
type ChatStyle = (typeof STYLE_OPTIONS)[number]['value'];

interface ChatSettings {
  style: ChatStyle;
  thinking: 'off' | 'auto' | 'on';
  temperature: number;
  topP: number;
  topK: number;
  maxTokens: number;
  documentIds: string[];
}

interface ChatMeta {
  provider?: string;
  model?: string;
  thinking?: string;
  rewritten?: string;
  latency?: number;
  tokens?: number;
  citations?: number;
  mock?: boolean;
  grounding?: { coverage: number; checked: number; ungrounded: { index: string; text: string }[] };
}

const SETTINGS_KEY = 'edu-kb.chat.settings.v1';
const DEFAULT_SETTINGS: ChatSettings = {
  style: 'balanced',
  thinking: 'off',
  temperature: 0.7,
  topP: 0.9,
  topK: 6,
  maxTokens: 768,
  documentIds: [],
};

function loadSettings(): ChatSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ChatSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      documentIds: Array.isArray(parsed.documentIds) ? parsed.documentIds : [],
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function isLocalId(id: string): boolean {
  return id.startsWith('local-');
}

function linkCitations(text: string): string {
  return text.replace(/\[(\d{1,2})\]/g, (_match, number: string) => `[\\[${number}\\]](#citation-${number})`);
}

function MarkdownAnswer({
  text,
  citations,
  onCitation,
}: {
  text: string;
  citations: Citation[];
  onCitation: (citation: Citation) => void;
}) {
  const components = useMemo<Components>(
    () => ({
      a({ href, children }) {
        const match = /^#citation-(\d+)$/.exec(href ?? '');
        if (match) {
          const citation = citations[Number(match[1]) - 1];
          if (citation) {
            return (
              <button type="button" className="citation-ref" onClick={() => onCitation(citation)}>
                {children}
              </button>
            );
          }
          return <span>{children}</span>;
        }
        return (
          <a href={href} target="_blank" rel="noreferrer">
            {children}
          </a>
        );
      },
    }),
    [citations, onCitation],
  );
  return (
    <div className="chat-markdown">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {linkCitations(text)}
      </ReactMarkdown>
    </div>
  );
}

function MessageMetaLine({ meta }: { meta?: ChatMeta }) {
  if (!meta) return null;
  const parts: string[] = [];
  if (meta.provider && meta.provider !== 'guardrail') {
    parts.push(meta.model ? `${meta.provider} · ${meta.model}` : meta.provider);
  }
  if (meta.latency && meta.latency > 0) parts.push(`${(meta.latency / 1000).toFixed(1)}s`);
  if (meta.tokens && meta.tokens > 0) parts.push(`${meta.tokens} tokens`);
  if (parts.length === 0) return null;
  return <div className="chat-meta-line">{parts.join('  ·  ')}</div>;
}

export default function ChatPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { tenantId } = useTenant();
  const { name } = usePrincipal();
  const api = useApi();
  const queryClient = useQueryClient();
  const { message, modal } = App.useApp();

  const [activeId, setActiveId] = useState(id ?? '');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [settings, setSettings] = useState<ChatSettings>(() => loadSettings());
  const [streaming, setStreaming] = useState(false);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [selectedCitation, setSelectedCitation] = useState<Citation | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const [meta, setMeta] = useState<Record<string, ChatMeta>>({});
  const [lastError, setLastError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const serverIdsRef = useRef<Record<string, string>>({});
  const listRef = useRef<HTMLDivElement | null>(null);
  const justCreatedRef = useRef(false);

  useEffect(() => {
    setActiveId(id ?? '');
  }, [id]);

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    if (justCreatedRef.current) {
      justCreatedRef.current = false;
      return;
    }
    setMessages([]);
  }, [activeId]);

  const sessionsQuery = useSessions(tenantId);
  const sessionQuery = useSession(streaming ? undefined : activeId || undefined, tenantId);
  const documentsQuery = useDocuments({ tenant_id: tenantId, page_size: 100 });

  useEffect(() => {
    if (sessionQuery.data && !streaming) {
      setMessages(sessionQuery.data.messages ?? []);
    }
  }, [sessionQuery.data, streaming]);

  useEffect(() => {
    const element = listRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages, streaming]);

  const documents = documentsQuery.data?.items ?? [];
  const documentOptions = useMemo(
    () => documents.map((document) => ({ value: document.id, label: document.title })),
    [documents],
  );

  const patchMessage = (idToPatch: string, updater: (item: ChatMessage) => ChatMessage) => {
    setMessages((previous) => previous.map((item) => (item.id === idToPatch ? updater(item) : item)));
  };

  const newSession = () => {
    abortRef.current?.abort();
    setActiveId('');
    setMessages([]);
    setInput('');
    setLastError(null);
    navigate('/chat');
  };

  const runChat = async (
    text: string,
    options: { regenerate?: boolean; appendUser?: boolean } = {},
  ) => {
    const trimmed = text.trim();
    if (!trimmed || streaming) return;
    if (options.regenerate && !activeId) return;
    if (options.appendUser !== false) setInput('');
    setLastError(null);

    const now = new Date().toISOString();
    const userMessage: ChatMessage = { id: `local-user-${Date.now()}`, role: 'user', content: trimmed, created_at: now };
    const assistantId = `local-assistant-${Date.now()}`;
    const assistantMessage: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      citations: [],
      created_at: now,
    };
    setMessages((previous) => [
      ...previous,
      ...(options.appendUser === false ? [] : [userMessage]),
      assistantMessage,
    ]);
    setStreaming(true);
    setStreamingId(assistantId);

    const controller = new AbortController();
    abortRef.current = controller;
    let sessionId = activeId;
    const filters = settings.documentIds.length > 0 ? { document_ids: settings.documentIds } : undefined;

    try {
      await api.chatStream(
        {
          session_id: activeId || undefined,
          message: trimmed,
          tenant_id: tenantId,
          top_k: settings.topK,
          style: settings.style,
          thinking: settings.thinking,
          temperature: settings.temperature,
          top_p: settings.topP,
          max_tokens: settings.maxTokens,
          history_limit: 10,
          regenerate: options.regenerate,
          filters,
        },
        (event: ChatStreamEvent) => {
          if (event.event === 'meta') {
            const data = event.data as {
              session_id?: string;
              message_id?: string;
              rewritten_query?: string;
              mock?: boolean;
              provider?: string;
              model?: string;
            };
            if (data.message_id) serverIdsRef.current[assistantId] = data.message_id;
            if (data.session_id) {
              sessionId = data.session_id;
              if (!activeId) {
                justCreatedRef.current = true;
                setActiveId(data.session_id);
                navigate(`/chat/${data.session_id}`, { replace: true });
              }
            }
            const metaKey = data.message_id ?? serverIdsRef.current[assistantId] ?? assistantId;
            setMeta((previous) => ({
              ...previous,
              [metaKey]: {
                ...previous[metaKey],
                rewritten: data.rewritten_query,
                mock: data.mock,
                provider: data.provider || previous[metaKey]?.provider,
                model: data.model || previous[metaKey]?.model,
              },
            }));
          } else if (event.event === 'citation') {
            const citation = event.data as Citation;
            patchMessage(assistantId, (item) => ({
              ...item,
              citations: [...(item.citations ?? []), citation],
            }));
          } else if (event.event === 'delta') {
            const data = event.data as { text?: string };
            if (data.text) {
              patchMessage(assistantId, (item) => ({ ...item, content: item.content + (data.text as string) }));
            }
          } else if (event.event === 'error') {
            const data = event.data as { message?: string };
            setLastError(data.message || '回答生成失败');
          } else if (event.event === 'grounding') {
            const data = event.data as { coverage: number; checked: number; ungrounded: { index: string; text: string }[] };
            const metaKey = serverIdsRef.current[assistantId] ?? assistantId;
            setMeta((previous) => ({
              ...previous,
              [metaKey]: { ...previous[metaKey], grounding: data },
            }));
          } else if (event.event === 'done') {
            const data = event.data as {
              message_id?: string;
              provider?: string;
              model?: string;
              thinking?: string;
              rewritten?: string;
              latency_ms?: number;
              usage?: { total_tokens?: number };
              citation_cnt?: number;
            };
            const metaKey = data.message_id ?? serverIdsRef.current[assistantId] ?? assistantId;
            setMeta((previous) => ({
              ...previous,
              [metaKey]: {
                ...previous[metaKey],
                provider: data.provider,
                model: data.model,
                thinking: data.thinking,
                rewritten: data.rewritten || previous[metaKey]?.rewritten,
                latency: data.latency_ms,
                tokens: data.usage?.total_tokens,
                citations: data.citation_cnt,
              },
            }));
          }
        },
        controller.signal,
      );
      if (sessionId) {
        void queryClient.invalidateQueries({ queryKey: ['session', sessionId, tenantId] });
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') {
        setLastError((error as Error).message || '问答失败');
        setMessages((previous) =>
          previous.map((item) =>
            item.id === assistantId && !item.content ? { ...item, content: '' } : item,
          ),
        );
      }
    } finally {
      setStreaming(false);
      setStreamingId(null);
      abortRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ['sessions', tenantId] });
      if (sessionId) {
        void queryClient.invalidateQueries({ queryKey: ['session', sessionId, tenantId] });
      }
    }
  };

  const confirmDeleteSession = (session: ChatSession) => {
    modal.confirm({
      title: '删除会话？',
      content: `「${session.title}」的消息将从历史中移除。`,
      okText: '删除',
      okButtonProps: { danger: true },
      onOk: async () => {
        await api.deleteSession(session.id, tenantId);
        if (session.id === activeId) newSession();
        void queryClient.invalidateQueries({ queryKey: ['sessions', tenantId] });
      },
    });
  };

  const submitRename = async (session: ChatSession) => {
    const title = renameText.trim();
    if (!title) return;
    try {
      await api.renameSession(session.id, title, tenantId);
      setRenamingId(null);
      void queryClient.invalidateQueries({ queryKey: ['sessions', tenantId] });
    } catch (error) {
      message.error((error as Error).message);
    }
  };

  const beginEdit = (item: ChatMessage) => {
    setEditingId(item.id);
    setEditText(item.content);
  };

  const submitEdit = async (item: ChatMessage) => {
    const trimmed = editText.trim();
    if (!trimmed || !activeId || isLocalId(item.id)) return;
    const index = messages.findIndex((candidate) => candidate.id === item.id);
    if (index < 0) return;
    try {
      await api.truncateSession(activeId, item.id, tenantId);
      setMessages((previous) => previous.slice(0, index));
      setEditingId(null);
      void queryClient.invalidateQueries({ queryKey: ['session', activeId, tenantId] });
      await runChat(trimmed);
    } catch (error) {
      message.error((error as Error).message);
    }
  };

  const regenerate = async (item: ChatMessage) => {
    if (!activeId || isLocalId(item.id) || streaming) return;
    const index = messages.findIndex((candidate) => candidate.id === item.id);
    if (index < 0) return;
    const prior = messages.slice(0, index);
    const lastUser = [...prior].reverse().find((candidate) => candidate.role === 'user');
    if (!lastUser) return;
    try {
      await api.truncateSession(activeId, item.id, tenantId);
      setMessages(prior);
      await runChat(lastUser.content, { regenerate: true, appendUser: false });
    } catch (error) {
      message.error((error as Error).message);
    }
  };

  const sendFeedback = async (item: ChatMessage, rating: 'up' | 'down') => {
    const sessionId = activeId;
    const messageId = serverIdsRef.current[item.id] ?? item.id;
    if (!sessionId || isLocalId(messageId)) return;
    try {
      await api.chatFeedback(sessionId, messageId, rating);
      setFeedback((previous) => ({ ...previous, [item.id]: rating }));
      message.success('感谢反馈');
    } catch (error) {
      message.error((error as Error).message);
    }
  };

  const sessions = sessionsQuery.data?.items ?? [];
  const styleLabel = STYLE_OPTIONS.find((option) => option.value === settings.style)?.label ?? '平衡';

  const settingsPanel = (
    <div className="chat-settings">
      <div className="chat-settings-row">
        <Typography.Text strong>回答风格</Typography.Text>
        <Segmented
          size="small"
          options={STYLE_OPTIONS}
          value={settings.style}
          onChange={(value) => setSettings((previous) => ({ ...previous, style: value as ChatStyle }))}
        />
      </div>
      <div className="chat-settings-row">
        <Typography.Text strong>思考模式</Typography.Text>
        <Segmented
          size="small"
          options={[
            { label: '关闭', value: 'off' },
            { label: '自动', value: 'auto' },
            { label: '开启', value: 'on' },
          ]}
          value={settings.thinking}
          onChange={(value) =>
            setSettings((previous) => ({ ...previous, thinking: value as ChatSettings['thinking'] }))
          }
        />
      </div>
      <div className="chat-settings-row">
        <Typography.Text strong>温度 {settings.temperature.toFixed(1)}</Typography.Text>
        <Slider
          min={0}
          max={1.5}
          step={0.1}
          value={settings.temperature}
          onChange={(value) => setSettings((previous) => ({ ...previous, temperature: Number(value) }))}
        />
      </div>
      <div className="chat-settings-row">
        <Typography.Text strong>Top P {settings.topP.toFixed(1)}</Typography.Text>
        <Slider
          min={0.1}
          max={1}
          step={0.05}
          value={settings.topP}
          onChange={(value) => setSettings((previous) => ({ ...previous, topP: Number(value) }))}
        />
      </div>
      <div className="chat-settings-row">
        <Typography.Text strong>检索条数</Typography.Text>
        <InputNumber
          min={3}
          max={20}
          value={settings.topK}
          onChange={(value) => setSettings((previous) => ({ ...previous, topK: Number(value) || 6 }))}
        />
        <Typography.Text strong>最大长度</Typography.Text>
        <Select
          style={{ width: 110 }}
          value={settings.maxTokens}
          options={[
            { value: 256, label: '256' },
            { value: 512, label: '512' },
            { value: 768, label: '768' },
            { value: 1024, label: '1024' },
            { value: 1536, label: '1536' },
          ]}
          onChange={(value) => setSettings((previous) => ({ ...previous, maxTokens: value }))}
        />
      </div>
      <div className="chat-settings-block">
        <Typography.Text strong>知识范围</Typography.Text>
        <Select
          mode="multiple"
          allowClear
          showSearch
          optionFilterProp="label"
          maxTagCount={2}
          placeholder="全部文档"
          style={{ width: '100%' }}
          loading={documentsQuery.isLoading}
          options={documentOptions}
          value={settings.documentIds}
          onChange={(value) => setSettings((previous) => ({ ...previous, documentIds: value }))}
        />
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          限定后只在这些文档中检索；留空表示全库。
        </Typography.Text>
      </div>
      <Divider style={{ margin: '10px 0' }} />
      <Button size="small" onClick={() => setSettings(DEFAULT_SETTINGS)}>
        恢复默认
      </Button>
    </div>
  );

  return (
    <div>
      <PageHeader
        title="知识问答"
        subtitle="基于知识库检索的 RAG 回答，引用可追溯"
        extra={
          <Space>
            <Tag color="blue">SSE 实时流</Tag>
            <Button icon={<PlusOutlined />} onClick={newSession}>
              新建会话
            </Button>
          </Space>
        }
      />

      <div className="chat-layout">
        <div className="chat-sessions">
          <div className="chat-sessions-head">
            <Space>
              <Typography.Text strong>会话</Typography.Text>
              {sessionsQuery.isFetching ? <Spin size="small" /> : null}
            </Space>
            <Button type="text" icon={<PlusOutlined />} onClick={newSession} aria-label="新建会话" />
          </div>
          <div className="chat-session-list">
            {sessions.length === 0 ? (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无会话" />
            ) : (
              sessions.map((session) => (
                <div
                  key={session.id}
                  className={`chat-session-item ${session.id === activeId ? 'active' : ''}`}
                  onClick={() => navigate(`/chat/${session.id}`)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') navigate(`/chat/${session.id}`);
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      {renamingId === session.id ? (
                        <Input
                          size="small"
                          autoFocus
                          value={renameText}
                          onClick={(event) => event.stopPropagation()}
                          onChange={(event) => setRenameText(event.target.value)}
                          onPressEnter={() => void submitRename(session)}
                        />
                      ) : (
                        <div className="chat-session-title">{session.title}</div>
                      )}
                      <div className="chat-session-meta">
                        {session.messages?.length ?? 0} 条 · <RelativeTime value={session.updated_at} />
                      </div>
                    </div>
                    <div className="chat-session-actions">
                      {renamingId === session.id ? (
                        <>
                          <Button
                            type="text"
                            size="small"
                            icon={<CheckOutlined />}
                            aria-label="保存标题"
                            onClick={(event) => {
                              event.stopPropagation();
                              void submitRename(session);
                            }}
                          />
                          <Button
                            type="text"
                            size="small"
                            icon={<CloseOutlined />}
                            aria-label="取消重命名"
                            onClick={(event) => {
                              event.stopPropagation();
                              setRenamingId(null);
                            }}
                          />
                        </>
                      ) : (
                        <>
                          <Button
                            type="text"
                            size="small"
                            icon={<EditOutlined />}
                            aria-label="重命名会话"
                            onClick={(event) => {
                              event.stopPropagation();
                              setRenamingId(session.id);
                              setRenameText(session.title);
                            }}
                          />
                          <Button
                            type="text"
                            size="small"
                            danger
                            icon={<DeleteOutlined />}
                            aria-label="删除会话"
                            onClick={(event) => {
                              event.stopPropagation();
                              confirmDeleteSession(session);
                            }}
                          />
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="chat-main">
          <div className="chat-messages" ref={listRef}>
            {sessionQuery.isLoading && activeId ? (
              <div className="full-page-center" style={{ minHeight: 240 }}>
                <Spin />
              </div>
            ) : messages.length === 0 ? (
              <div className="chat-empty">
                <Empty
                  image={<RobotOutlined style={{ fontSize: 56, color: '#1677ff' }} />}
                  description={
                    <Space direction="vertical" size="small">
                      <Typography.Text strong>从知识库获得有引用的回答</Typography.Text>
                      <Typography.Text type="secondary">
                        会先检索相关段落，再生成带引用的回答；支持多轮追问、无证据拒答。
                      </Typography.Text>
                    </Space>
                  }
                >
                  <Space wrap>
                    {SUGGESTIONS.map((suggestion) => (
                      <Button key={suggestion} onClick={() => void runChat(suggestion)}>
                        {suggestion}
                      </Button>
                    ))}
                  </Space>
                </Empty>
              </div>
            ) : (
              messages.map((item) => (
                <div key={item.id} className={`chat-message ${item.role}`}>
                  <Avatar
                    className="chat-avatar"
                    icon={item.role === 'user' ? <UserOutlined /> : <RobotOutlined />}
                    style={item.role === 'assistant' ? { backgroundColor: '#1677ff' } : undefined}
                  />
                  <div className="chat-bubble">
                    {editingId === item.id ? (
                      <div className="chat-edit">
                        <Input.TextArea
                          value={editText}
                          autoSize={{ minRows: 2, maxRows: 6 }}
                          onChange={(event) => setEditText(event.target.value)}
                        />
                        <Space style={{ marginTop: 8 }}>
                          <Button size="small" type="primary" onClick={() => void submitEdit(item)}>
                            保存并重发
                          </Button>
                          <Button size="small" onClick={() => setEditingId(null)}>
                            取消
                          </Button>
                        </Space>
                      </div>
                    ) : item.content ? (
                      <MarkdownAnswer
                        text={item.content}
                        citations={item.citations ?? []}
                        onCitation={setSelectedCitation}
                      />
                    ) : item.id === streamingId ? (
                      <span className="chat-typing">
                        <span className="chat-typing-dot" />
                        <span className="chat-typing-dot" />
                        <span className="chat-typing-dot" />
                      </span>
                    ) : null}

                    {item.role === 'assistant' && item.content && item.id !== streamingId ? (
                      <div className="chat-answer-footer">
                        <MessageMetaLine meta={meta[item.id]} />
                        {meta[item.id]?.grounding && meta[item.id]!.grounding!.ungrounded.length > 0 ? (
                          <Alert
                            style={{ marginTop: 8 }}
                            type="warning"
                            showIcon
                            message={`有 ${meta[item.id]!.grounding!.ungrounded.length} 句缺少资料依据（覆盖 ${Math.round(meta[item.id]!.grounding!.coverage * 100)}%）`}
                            description={
                              <ul style={{ margin: 0, paddingLeft: 18 }}>
                                {meta[item.id]!.grounding!.ungrounded.map((sentence) => (
                                  <li key={sentence.index}>{sentence.text}</li>
                                ))}
                              </ul>
                            }
                          />
                        ) : null}
                        {meta[item.id]?.rewritten ? (
                          <Tooltip title={`检索改写：${meta[item.id]?.rewritten}`}>
                            <Tag className="chat-rewrite-tag">已按上下文改写检索</Tag>
                          </Tooltip>
                        ) : null}
                        <Space size={2} wrap>
                          <Button
                            size="small"
                            type={feedback[item.id] === 'up' || item.feedback === 'up' ? 'primary' : 'text'}
                            icon={<LikeOutlined />}
                            onClick={() => void sendFeedback(item, 'up')}
                          >
                            有帮助
                          </Button>
                          <Button
                            size="small"
                            type={feedback[item.id] === 'down' || item.feedback === 'down' ? 'primary' : 'text'}
                            icon={<DislikeOutlined />}
                            onClick={() => void sendFeedback(item, 'down')}
                          >
                            需改进
                          </Button>
                          <Button
                            size="small"
                            type="text"
                            icon={<CopyOutlined />}
                            onClick={() => {
                              void navigator.clipboard.writeText(item.content);
                              message.success('已复制');
                            }}
                          >
                            复制
                          </Button>
                          {activeId && !isLocalId(item.id) ? (
                            <Button
                              size="small"
                              type="text"
                              icon={<ReloadOutlined />}
                              onClick={() => void regenerate(item)}
                            >
                              重新生成
                            </Button>
                          ) : null}
                        </Space>
                      </div>
                    ) : null}

                    {item.role === 'user' && editingId !== item.id && activeId && !isLocalId(item.id) ? (
                      <div className="chat-user-actions">
                        <Button
                          size="small"
                          type="text"
                          icon={<EditOutlined />}
                          onClick={() => beginEdit(item)}
                        >
                          编辑
                        </Button>
                      </div>
                    ) : null}

                    {item.citations && item.citations.length > 0 ? (
                      <div className="chat-citations">
                        <div className="chat-citations-head">来源 · {item.citations.length}</div>
                        {item.citations.map((citation) => (
                          <div
                            key={citation.chunk_id}
                            className="citation-card"
                            role="button"
                            tabIndex={0}
                            onClick={() => setSelectedCitation(citation)}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter') setSelectedCitation(citation);
                            }}
                          >
                            <div className="citation-title">
                              <MessageOutlined />
                              <span>{citation.document_title}</span>
                              {citation.page > 0 ? <Tag style={{ marginLeft: 'auto' }}>第 {citation.page} 页</Tag> : null}
                            </div>
                            <div className="citation-text">{citation.text}</div>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>
              ))
            )}
          </div>

          {lastError ? (
            <Alert
              type="warning"
              showIcon
              closable
              message={lastError}
              onClose={() => setLastError(null)}
              style={{ margin: '0 16px 8px' }}
            />
          ) : null}

          <div className="chat-composer">
            <div className="chat-composer-bar">
              <Popover trigger="click" placement="topRight" content={settingsPanel} title="对话设置">
                <Button size="small" type="text" icon={<SettingOutlined />}>
                  对话设置
                </Button>
              </Popover>
              {settings.documentIds.length > 0 ? (
                <Tag closable onClose={() => setSettings((previous) => ({ ...previous, documentIds: [] }))}>
                  限定 {settings.documentIds.length} 份文档
                </Tag>
              ) : (
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  全库检索
                </Typography.Text>
              )}
              <Typography.Text type="secondary" style={{ fontSize: 12, marginLeft: 'auto' }}>
                {styleLabel} · 温度 {settings.temperature.toFixed(1)} · TopK {settings.topK}
              </Typography.Text>
            </div>
            <div className="chat-input-row">
              <Input.TextArea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder={`向知识库提问${name ? `，${name}` : ''}… Enter 发送，Shift+Enter 换行`}
                autoSize={{ minRows: 2, maxRows: 8 }}
                disabled={streaming}
                onPressEnter={(event) => {
                  if (!event.shiftKey) {
                    event.preventDefault();
                    void runChat(input);
                  }
                }}
              />
              {streaming ? (
                <Button danger icon={<StopOutlined />} onClick={() => abortRef.current?.abort()}>
                  停止
                </Button>
              ) : (
                <Button type="primary" icon={<SendOutlined />} disabled={!input.trim()} onClick={() => void runChat(input)}>
                  发送
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <Drawer title="引用原文" open={Boolean(selectedCitation)} onClose={() => setSelectedCitation(null)} width={520}>
        {selectedCitation ? (
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <Space wrap>
              <Tag color="blue">{selectedCitation.document_title}</Tag>
              {selectedCitation.page > 0 ? <Tag>第 {selectedCitation.page} 页</Tag> : null}
              <Tag>chunk #{selectedCitation.seq}</Tag>
              <Tag color="green">score {scorePercent(selectedCitation.score)}</Tag>
            </Space>
            <Typography.Paragraph style={{ lineHeight: 1.85 }}>{selectedCitation.text}</Typography.Paragraph>
            <Space wrap>
              <Button
                type="primary"
                onClick={() => navigate(`/documents/${selectedCitation.document_id}?chunk=${selectedCitation.seq}`)}
              >
                定位到 chunk
              </Button>
              <Button onClick={() => navigate(`/documents/${selectedCitation.document_id}`)}>打开文档详情</Button>
            </Space>
          </Space>
        ) : null}
      </Drawer>
    </div>
  );
}
