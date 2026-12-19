import { useEffect, useMemo, useState } from 'react';
import { Alert, App, Button, Input, List, Space, Spin, Tag, Typography } from 'antd';
import { DownloadOutlined, ReloadOutlined, SendOutlined } from '@ant-design/icons';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useQueryClient } from '@tanstack/react-query';
import {
  RelativeTime,
  SectionCard,
  useApi,
  useSkillWork,
  type ArtifactContract,
  type SkillRun,
  type SkillWorkMessage,
  type SkillWorkVersion,
} from '@edu-kb/shared';

/**
 * SkillWorkbench (ADR-1025): browse the current version and keep editing it in
 * a conversation. Each revision streams like the original run; client-rendered
 * formats are rendered locally and uploaded as the next immutable version.
 */

const MODE_HINT: Record<string, string> = {
  rerun_only: '该能力依赖实时数据或确定性计算，不能对话改稿；可重新运行生成新版本。',
  followup: '追问会基于当前版本内容回答，默认不重新检索知识库。',
  markdown_edit: '指出要改的部分即可；未涉及的段落保持原样。',
  spec_edit: '指令会转成受限 JSON Patch，只改对应字段。',
  deck_edit: '例如“第 3 页换一个生活例子”“练习页减少到 1 页”；其他页保持原样。',
};

type PendingClient = {
  runId: string;
  contract: ArtifactContract;
  spec: unknown;
};

export default function SkillWorkbench({ workId, compact = false }: { workId: string; compact?: boolean }) {
  const api = useApi();
  const queryClient = useQueryClient();
  const { message } = App.useApp();
  const workQuery = useSkillWork(workId);
  const detail = workQuery.data;
  const [streaming, setStreaming] = useState('');
  const [busy, setBusy] = useState(false);
  const [instruction, setInstruction] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState<PendingClient | null>(null);
  const [viewRunId, setViewRunId] = useState<string>('');
  const [viewRun, setViewRun] = useState<SkillRun | null>(null);

  const currentRunId = detail?.work.current_run_id ?? '';
  const activeRunId = viewRunId || currentRunId;
  const revisionMode = detail?.revision_mode ?? 'rerun_only';

  useEffect(() => {
    if (!detail) return;
    if (!viewRunId) setViewRunId(detail.work.current_run_id);
  }, [detail, viewRunId]);

  useEffect(() => {
    if (!activeRunId || activeRunId === detail?.current_run?.id) {
      setViewRun(detail?.current_run ?? null);
      return;
    }
    let cancelled = false;
    api.getSkillRun(activeRunId).then((run) => {
      if (!cancelled) setViewRun(run);
    }).catch(() => {
      if (!cancelled) setViewRun(null);
    });
    return () => { cancelled = true; };
  }, [api, activeRunId, detail?.current_run]);

  const versions = detail?.versions ?? [];
  const messages = detail?.messages ?? [];
  const skillName = detail?.skill_name || detail?.work.skill_id || '';

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['skill-work', workId] });
    void queryClient.invalidateQueries({ queryKey: ['skill-works'] });
    void queryClient.invalidateQueries({ queryKey: ['skill-runs'] });
  };

  const runRevision = async () => {
    const text = instruction.trim();
    if (!text) {
      message.warning('请写明要修改什么');
      return;
    }
    setBusy(true);
    setError('');
    setStreaming('');
    setPending(null);
    let runId = '';
    try {
      await api.skillRevisionStream(
        workId,
        text,
        (event) => {
          if (event.event === 'delta') {
            const payload = event.data as { text?: string };
            setStreaming((prev) => prev + (payload.text ?? ''));
          } else if (event.event === 'meta') {
            const payload = event.data as { run_id?: string };
            if (payload.run_id) runId = payload.run_id;
          } else if (event.event === 'awaiting_client') {
            const payload = event.data as { run_id?: string; artifact_contract?: ArtifactContract; spec?: unknown };
            if (payload.run_id) runId = payload.run_id;
            if (payload.artifact_contract && payload.run_id) {
              setPending({ runId: payload.run_id, contract: payload.artifact_contract, spec: payload.spec });
            }
          } else if (event.event === 'done') {
            const payload = event.data as { run_id?: string };
            if (payload.run_id) runId = payload.run_id;
            setInstruction('');
            refresh();
          } else if (event.event === 'error') {
            const payload = event.data as { message?: string; code?: string };
            setError(payload.message ?? payload.code ?? '改稿失败');
          }
        },
      );
      if (runId) setViewRunId('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
      refresh();
    }
  };

  const rerun = async () => {
    setBusy(true);
    setError('');
    setStreaming('');
    setPending(null);
    try {
      await api.skillRerunStream(workId, (event) => {
        if (event.event === 'delta') {
          const payload = event.data as { text?: string };
          setStreaming((prev) => prev + (payload.text ?? ''));
        } else if (event.event === 'awaiting_client') {
          const payload = event.data as { run_id?: string; artifact_contract?: ArtifactContract; spec?: unknown };
          if (payload.run_id && payload.artifact_contract) {
            setPending({ runId: payload.run_id, contract: payload.artifact_contract, spec: payload.spec });
          }
        } else if (event.event === 'done') {
          setStreaming('');
          refresh();
        } else if (event.event === 'error') {
          const payload = event.data as { message?: string; code?: string };
          setError(payload.message ?? payload.code ?? '重跑失败');
        }
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
      refresh();
    }
  };

  const setCurrent = async (version: SkillWorkVersion) => {
    try {
      await api.setSkillWorkCurrent(workId, version.run_id);
      setViewRunId(version.run_id);
      refresh();
      message.success(`已切到 v${version.version_no}`);
    } catch (err) {
      message.error((err as Error).message);
    }
  };

  const downloadVersion = async (runId: string, filename?: string) => {
    try {
      const blob = await api.downloadSkillArtifact(runId);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename || 'artifact';
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (err) {
      message.error((err as Error).message);
    }
  };

  if (workQuery.isLoading) return <Spin />;
  if (!detail) return <Alert type="warning" showIcon message="作品暂时不可用" />;

  return (
    <div className={`skill-workbench${compact ? ' compact' : ''}`}>
      <div className="skill-workbench-head">
        <div>
          <Typography.Title level={5} style={{ margin: 0 }}>{detail.work.title || skillName}</Typography.Title>
          <Space wrap size={8}>
            <Tag>{skillName}</Tag>
            <Tag color="blue">{activeRunId ? `当前 v${versionOf(versions, activeRunId)}` : '尚无版本'}</Tag>
            <Typography.Text type="secondary"><RelativeTime value={detail.work.updated_at} /></Typography.Text>
          </Space>
        </div>
        <Space wrap>
          {activeRunId && versionOf(versions, activeRunId) > 0 && (
            <Button icon={<DownloadOutlined />} onClick={() => downloadVersion(activeRunId, versionById(versions, activeRunId)?.filename)}>
              下载当前版本
            </Button>
          )}
        </Space>
      </div>

      <div className="skill-workbench-body">
        <div className="skill-workbench-preview">
          {busy && streaming ? (
            <div className="skill-workbench-stream"><pre>{streaming}</pre></div>
          ) : (
            <WorkPreview run={viewRun} detail={detail} activeRunId={activeRunId} />
          )}
          {pending && (
            <ClientRenderActions
              pending={pending}
              onDone={() => { setPending(null); setStreaming(''); refresh(); }}
            />
          )}
          {error && <Alert type="error" showIcon message={error} style={{ marginTop: 12 }} />}
        </div>

        <div className="skill-workbench-side">
          <SectionCard title="版本">
            <List
              size="small"
              dataSource={versions}
              locale={{ emptyText: '尚无版本' }}
              renderItem={(version) => (
                <List.Item
                  className={version.run_id === detail.work.current_run_id ? 'is-current' : ''}
                  actions={[
                    version.status === 'succeeded' && version.run_id !== detail.work.current_run_id ? (
                      <Button key="current" size="small" type="link" onClick={() => setCurrent(version)}>回退</Button>
                    ) : null,
                    version.artifact_id ? (
                      <Button key="download" size="small" type="text" icon={<DownloadOutlined />}
                        onClick={() => downloadVersion(version.run_id, version.filename)} />
                    ) : null,
                  ].filter(Boolean)}
                  onClick={() => setViewRunId(version.run_id)}
                >
                  <Space direction="vertical" size={0}>
                    <Space size={6}>
                      <Tag color={version.status === 'succeeded' ? 'green' : version.status === 'running' ? 'blue' : 'red'}>
                        v{version.version_no}
                      </Tag>
                      <Typography.Text type="secondary">
                        {version.revision_mode === 'initial' ? '初始生成' : version.instruction || version.revision_mode}
                      </Typography.Text>
                    </Space>
                    {version.error_code ? (
                      <Typography.Text type="danger">{version.error_code}</Typography.Text>
                    ) : null}
                  </Space>
                </List.Item>
              )}
            />
          </SectionCard>

          <SectionCard title="对话改稿">
            <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 8 }}>
              {MODE_HINT[revisionMode] ?? ''}
            </Typography.Text>
            {messages.length > 0 && (
              <div className="skill-workbench-messages">
                {messages.map((msg) => <MessageBubble key={msg.id} message={msg} />)}
              </div>
            )}
            {revisionMode === 'rerun_only' ? (
              <Button block icon={<ReloadOutlined />} loading={busy} onClick={rerun}>
                重新运行生成新版本
              </Button>
            ) : (
              <Space.Compact block>
                <Input.TextArea
                  autoSize={{ minRows: 2, maxRows: 5 }}
                  value={instruction}
                  placeholder="例如：第 3 页换一个生活例子；删掉练习页"
                  onChange={(event) => setInstruction(event.target.value)}
                  disabled={busy}
                />
                <Button type="primary" icon={<SendOutlined />} loading={busy} onClick={runRevision}>
                  发送
                </Button>
              </Space.Compact>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: SkillWorkMessage }) {
  const assistant = message.role === 'assistant';
  return (
    <div className={`skill-message ${assistant ? 'assistant' : 'user'} ${message.kind === 'error' ? 'error' : ''}`}>
      <Typography.Text strong>{assistant ? '助手' : '我'}</Typography.Text>
      <div>{assistant ? <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown> : message.content}</div>
    </div>
  );
}

function versionOf(versions: SkillWorkVersion[], runId: string) {
  return versions.find((v) => v.run_id === runId)?.version_no ?? 0;
}

function versionById(versions: SkillWorkVersion[], runId: string) {
  return versions.find((v) => v.run_id === runId);
}

function WorkPreview({ run, detail, activeRunId }: { run: SkillRun | null; detail: { content_kind?: string }; activeRunId: string }) {
  if (!run) {
    return <Alert type="info" showIcon message="选择一个版本查看内容" />;
  }
  const contentType = run.content_kind || detail.content_kind || 'markdown';
  if (contentType === 'deck_spec' && run.spec) {
    return (
      <div>
        <Alert type="info" showIcon message="内容预览；最终母版与版式以下载的 PPTX 为准" style={{ marginBottom: 10 }} />
        <DeckPreview spec={run.spec as Record<string, unknown>} />
      </div>
    );
  }
  if (contentType === 'json_spec' && run.spec) {
    return <pre className="skill-workbench-json">{JSON.stringify(run.spec, null, 2)}</pre>;
  }
  if (run.status === 'awaiting_client') {
    return <Alert type="info" showIcon message="该版本等待在本机渲染，请在下方完成渲染并保存" />;
  }
  return (
    <div className="skill-workbench-markdown">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{run.output ?? '（无内容）'}</ReactMarkdown>
    </div>
  );
}

type DeckSlide = {
  title?: string;
  layout?: string;
  bullets?: string[];
  notes?: string;
  table?: { headers?: string[]; rows?: string[][] };
  chart?: { type?: string; labels?: string[]; values?: number[] };
};

function DeckPreview({ spec }: { spec: Record<string, unknown> }) {
  const slides = ((spec.slides as DeckSlide[] | undefined) ?? []).filter(Boolean);
  const [index, setIndex] = useState(0);
  // A shorter version must not leave the pager past its last slide.
  const safeIndex = Math.min(index, Math.max(slides.length - 1, 0));
  const slide = slides[safeIndex];
  const theme = useMemo(() => ({
    titleBackground: '#1E3A8A', sectionBackground: '#1D4ED8',
    background: '#FFFFFF', accent: '#2563EB', title: '#1F2937', body: '#374151', muted: '#6B7280',
  }), []);
  if (!slides.length) return <Alert type="warning" showIcon message="该版本没有可预览的幻灯片" />;
  const dark = slide.layout === 'title' || slide.layout === 'section';
  return (
    <div className="deck-preview">
      <div
        className="deck-preview-slide"
        style={{
          background: slide.layout === 'title' ? theme.titleBackground : slide.layout === 'section' ? theme.sectionBackground : theme.background,
          color: dark ? '#FFFFFF' : theme.title,
        }}
      >
        <div className="deck-preview-title">{slide.title || ''}</div>
        {slide.layout !== 'title' && slide.layout !== 'section' && <div className="deck-preview-rule" style={{ background: theme.accent }} />}
        {slide.bullets && slide.bullets.length > 0 && (
          <ul className="deck-preview-bullets" style={{ color: dark ? '#E0E7FF' : theme.body }}>
            {slide.table && slide.table.rows ? (
              <></>
            ) : null}
            {slide.bullets.filter(Boolean).map((bullet, i) => <li key={i}>{bullet}</li>)}
          </ul>
        )}
        {slide.table && slide.table.rows && (
          <table className="deck-preview-table">
            {slide.table.headers && (
              <thead><tr>{slide.table.headers.map((cell, i) => <th key={i}>{cell}</th>)}</tr></thead>
            )}
            <tbody>
              {slide.table.rows.map((row, r) => <tr key={r}>{row.map((cell, c) => <td key={c}>{cell}</td>)}</tr>)}
            </tbody>
          </table>
        )}
        {slide.chart && slide.chart.values && slide.chart.values.length > 0 && (
          <div className="deck-preview-chart">
            {slide.chart.values.map((value, i) => {
              const max = Math.max(...(slide.chart?.values ?? [1]), 1);
              return (
                <div key={i} className="deck-preview-bar-row">
                  <span className="deck-preview-bar-label">{slide.chart?.labels?.[i] ?? i + 1}</span>
                  <span className="deck-preview-bar" style={{ width: `${Math.max(4, (value / max) * 100)}%`, background: theme.accent }} />
                </div>
              );
            })}
          </div>
        )}
        {slide.notes && <div className="deck-preview-notes">讲者备注：{slide.notes}</div>}
      </div>
      <div className="deck-preview-foot">
        <Button size="small" disabled={safeIndex === 0} onClick={() => setIndex(safeIndex - 1)}>上一页</Button>
        <Typography.Text type="secondary">{safeIndex + 1} / {slides.length}</Typography.Text>
        <Button size="small" disabled={safeIndex >= slides.length - 1} onClick={() => setIndex(safeIndex + 1)}>下一页</Button>
      </div>
    </div>
  );
}

function ClientRenderActions({ pending, onDone }: { pending: PendingClient; onDone: () => void }) {
  const api = useApi();
  const { message } = App.useApp();
  const [busy, setBusy] = useState(false);
  const formats = pending.contract.formats ?? [];

  const save = async (blob: Blob, filename: string) => {
    if (blob.size > pending.contract.max_bytes) {
      message.error(`生成文件 ${(blob.size / 1048576).toFixed(1)} MiB 超过上限`);
      return;
    }
    const file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
    await api.uploadSkillArtifact(pending.runId, file, { role: 'primary' });
    await api.completeSkillRun(pending.runId, { status: 'succeeded' });
    message.success(`新版本已保存：${filename}`);
    onDone();
  };

  const renderPptx = async () => {
    setBusy(true);
    try {
      const { parseDeckSpec } = await import('@edu-kb/shared/skills');
      const { renderDeckPptx, pptxFilename } = await import('@edu-kb/shared/skills-pptx');
      const deck = parseDeckSpec(pending.spec);
      await save(await renderDeckPptx(deck), pptxFilename(deck.title));
    } catch (err) {
      message.error(`PPT 渲染失败：${(err as Error).message}`);
    } finally { setBusy(false); }
  };

  const renderDocx = async () => {
    setBusy(true);
    try {
      const { renderMarkdownDocx, docxFilename } = await import('@edu-kb/shared/skills-docx');
      const spec = pending.spec as { text?: string } | string;
      const markdown = typeof spec === 'string' ? spec : spec.text ?? '';
      await save(await renderMarkdownDocx(markdown, '修订稿'), docxFilename('修订稿'));
    } catch (err) {
      message.error(`DOCX 渲染失败：${(err as Error).message}`);
    } finally { setBusy(false); }
  };

  // A client-render version parks the work at awaiting_client; without a way
  // out, a browser that cannot render (or a teacher who changed their mind)
  // would block every later revision with E_WORK_BUSY.
  const abandon = async () => {
    setBusy(true);
    try {
      await api.completeSkillRun(pending.runId, { status: 'failed', error_code: 'E_CLIENT_ABANDONED' });
      message.info('已放弃该版本，作品仍停留在上一版');
      onDone();
    } catch (err) {
      message.error((err as Error).message);
    } finally { setBusy(false); }
  };

  const renderGlb = async () => {
    setBusy(true);
    try {
      const { parseSceneSpec } = await import('@edu-kb/shared/skills');
      const { renderSceneGlb, sceneFilename } = await import('@edu-kb/shared/skills-three');
      const scene = parseSceneSpec(pending.spec);
      const title = (pending.spec as { title?: string } | null)?.title;
      await save(await renderSceneGlb(scene), sceneFilename(title || '3D课件'));
    } catch (err) {
      message.error(`GLB 渲染失败：${(err as Error).message}`);
    } finally { setBusy(false); }
  };

  return (
    <Alert
      type="info"
      showIcon
      style={{ marginTop: 12 }}
      message="该版本在你的浏览器中渲染"
      description={`允许格式：${formats.join(' / ')}；渲染后上传并核对 SHA-256。`}
      action={
        <Space direction="vertical">
          {formats.includes('pptx') && <Button type="primary" loading={busy} onClick={renderPptx}>生成 PPTX 并保存</Button>}
          {formats.includes('docx') && <Button type="primary" loading={busy} onClick={renderDocx}>生成 DOCX 并保存</Button>}
          {(formats.includes('glb') || formats.includes('gltf')) && <Button type="primary" loading={busy} onClick={renderGlb}>生成 GLB 并保存</Button>}
          {formats.includes('webm') || formats.includes('mp4') ? (
            <Typography.Text type="secondary" style={{ maxWidth: 220 }}>
              视频类修订请在该技能的运行面板完成本机渲染。
            </Typography.Text>
          ) : null}
          <Button size="small" danger onClick={abandon} disabled={busy}>放弃此版本</Button>
        </Space>
      }
    />
  );
}
