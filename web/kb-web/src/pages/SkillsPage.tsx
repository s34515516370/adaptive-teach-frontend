import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
// eslint-disable-next-line import/no-extraneous-dependencies
import ReactMarkdown from 'react-markdown';
// eslint-disable-next-line import/no-extraneous-dependencies
import remarkGfm from 'remark-gfm';
import {
  Alert,
  Button,
  Card,
  Col,
  Drawer,
  Empty,
  Input,
  InputNumber,
  List,
  Modal,
  Row,
  Select,
  Space,
  Spin,
  Switch,
  Tag,
  Tooltip,
  Typography,
  Upload,
  message,
} from 'antd';
import {
  ArrowRightOutlined,
  CheckOutlined,
  CopyOutlined,
  DeleteOutlined,
  DownloadOutlined,
  ExperimentOutlined,
  FolderOpenOutlined,
  HistoryOutlined,
  PlayCircleOutlined,
  ReloadOutlined,
  ScanOutlined,
  ThunderboltOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import {
  EmptyState,
  PageHeader,
  RelativeTime,
  SectionCard,
  useApi,
  useDeckTemplates,
  usePrincipal,
  useSkillRuns,
  useSkills,
} from '@edu-kb/shared';
import type { ArtifactContract, DeckTemplate, SkillInputField, TeachingSkill } from '@edu-kb/shared';
import OcrAnswerOverlay, { type OcrPreview } from '../components/OcrAnswerOverlay';
import SkillWorkbench from '../components/skills/SkillWorkbench';
import { downloadBlob } from '../utils/files';

const CATEGORY_COLORS: Record<string, string> = {
  教学设计: 'blue',
  内容媒体: 'purple',
  测评: 'orange',
  辅导: 'green',
  课堂: 'cyan',
  分析: 'gold',
  平台: 'default',
};

// Common first-week tasks; keeping them first saves teachers a scroll.
const FEATURED = ['tc-04', 'tc-05', 'tc-06', 'tc-09', 'tc-25'];

// three.js only loads when a teacher previews or exports a 3D scene.
const ScenePreview = lazy(() => import('@edu-kb/shared/skills-three'));

// The grading/vote panels pull in SheetJS; keep them out of the page bundle.
const GradingPanel = lazy(() => import('../components/GradingPanel'));
const VotePanel = lazy(() => import('../components/VotePanel'));

const MODE_LABELS: Record<string, string> = {
  llm: '本地大模型',
  rag: '校本知识库',
  local: '本地引擎 · 即时',
};

const RUN_STATUS: Record<string, { label: string; color: string }> = {
  succeeded: { label: '已完成', color: 'green' },
  failed: { label: '失败', color: 'red' },
  running: { label: '生成中', color: 'blue' },
  awaiting_client: { label: '等待本机渲染', color: 'purple' },
};

function SkillFormField({
  field,
  value,
  onChange,
}: {
  field: SkillInputField;
  value: string | number | undefined;
  onChange: (value: string | number | undefined) => void;
}) {
  if (field.type === 'textarea') {
    return (
      <Input.TextArea
        value={value as string | undefined}
        onChange={(event) => onChange(event.target.value)}
        placeholder={field.placeholder}
        maxLength={field.max_length}
        autoSize={{ minRows: 3, maxRows: 10 }}
        showCount={Boolean(field.max_length)}
      />
    );
  }
  if (field.type === 'select') {
    return (
      <Select
        value={value as string | undefined}
        onChange={onChange}
        options={(field.options ?? []).map((option) => ({ value: option, label: option }))}
        placeholder={field.placeholder ?? '请选择'}
        allowClear
      />
    );
  }
  if (field.type === 'switch') {
    return (
      <Switch
        checked={value === '是'}
        onChange={(next) => onChange(next ? '是' : '否')}
      />
    );
  }
  if (field.type === 'number') {
    return (
      <InputNumber
        value={value as number | undefined}
        onChange={(next) => onChange(next ?? undefined)}
        placeholder={field.placeholder}
        style={{ width: '100%' }}
      />
    );
  }
  return (
    <Input
      value={value as string | undefined}
      onChange={(event) => onChange(event.target.value)}
      placeholder={field.placeholder}
      maxLength={field.max_length}
    />
  );
}

function SkillCard({
  skill,
  onOpen,
}: {
  skill: TeachingSkill;
  onOpen: (skill: TeachingSkill) => void;
}) {
  const featured = FEATURED.includes(skill.id);
  return (
    <Card hoverable size="small" className="skill-card" onClick={() => onOpen(skill)}>
      <div className="skill-card-head">
        <Space wrap size={4}>
          <Tag color={CATEGORY_COLORS[skill.category] ?? 'default'}>{skill.category}</Tag>
          {featured && <Tag color="gold">常用</Tag>}
          {!skill.enabled && <Tag color="red">已停用</Tag>}
        </Space>
        <Typography.Text type="secondary" className="skill-card-fr">
          {skill.fr}
        </Typography.Text>
      </div>
      <Typography.Title level={5} className="skill-card-title">
        {skill.name}
      </Typography.Title>
      <Typography.Paragraph type="secondary" ellipsis={{ rows: 2 }} className="skill-card-summary">
        {skill.summary}
      </Typography.Paragraph>
      <div className="skill-card-outputs">
        {skill.outputs.slice(0, 3).map((output) => (
          <span key={output} className="skill-output-chip">
            {output}
          </span>
        ))}
      </div>
      <div className="skill-card-foot">
        <span className="skill-mode">{MODE_LABELS[skill.mode] ?? skill.mode}</span>
        <span className="skill-run-link">
          运行 <ArrowRightOutlined />
        </span>
      </div>
    </Card>
  );
}

export default function SkillsPage() {
  const api = useApi();
  const navigate = useNavigate();
  const principal = usePrincipal();
  const queryClient = useQueryClient();
  const skillsQuery = useSkills();
  const runsQuery = useSkillRuns({ limit: 20 });
  const templatesQuery = useDeckTemplates();
  const [category, setCategory] = useState('');
  const [keyword, setKeyword] = useState('');
  const [selected, setSelected] = useState<TeachingSkill | null>(null);
  const [values, setValues] = useState<Record<string, string | number>>({});
  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState('');
  const [citations, setCitations] = useState<
    { index: number; title: string; chunk_id: string; page?: number; seq?: number }[]
  >([]);
  const [runId, setRunId] = useState('');
  const [workId, setWorkId] = useState('');
  const [artifactName, setArtifactName] = useState('');
  const [error, setError] = useState('');
  const [tokens, setTokens] = useState(0);
  const [copied, setCopied] = useState(false);
  const [contract, setContract] = useState<ArtifactContract | null>(null);
  const [uploading, setUploading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [specDraft, setSpecDraft] = useState<unknown>(null);
  const [sceneOpen, setSceneOpen] = useState(false);
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrStatus, setOcrStatus] = useState('');
  const [ocrPreview, setOcrPreview] = useState<OcrPreview | null>(null);
  const [packaging, setPackaging] = useState(false);
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [templateFile, setTemplateFile] = useState<File | null>(null);
  const [templateName, setTemplateName] = useState('');
  const [templateSource, setTemplateSource] = useState('');
  const [templateLicense, setTemplateLicense] = useState('');
  const [templateUploading, setTemplateUploading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // Free the object URL whenever the preview is replaced or the page unmounts.
  useEffect(() => {
    if (!ocrPreview) return;
    return () => URL.revokeObjectURL(ocrPreview.url);
  }, [ocrPreview]);

  const canAdmin = principal.roles.includes('platform-admin') || principal.roles.includes('tenant-admin');
  const skills = skillsQuery.data?.skills ?? [];
  const deckTemplates = templatesQuery.data?.templates ?? [];
  const chosenTemplate = deckTemplates.find((item) => item.id === String(values.template ?? ''));

  const categories = useMemo(
    () => [...new Set(skills.map((skill) => skill.category))],
    [skills],
  );
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const skill of skills) counts[skill.category] = (counts[skill.category] ?? 0) + 1;
    return counts;
  }, [skills]);
  const filtered = useMemo(() => {
    const term = keyword.trim().toLowerCase();
    const matches = skills.filter((skill) => {
      if (category && skill.category !== category) return false;
      if (!term) return true;
      return (
        skill.name.toLowerCase().includes(term) ||
        skill.summary.toLowerCase().includes(term) ||
        skill.id.toLowerCase().includes(term) ||
        skill.fr.toLowerCase().includes(term)
      );
    });
    return matches.sort((a, b) => {
      const left = FEATURED.includes(a.id) ? 0 : 1;
      const right = FEATURED.includes(b.id) ? 0 : 1;
      return left - right || a.id.localeCompare(b.id);
    });
  }, [skills, category, keyword]);

  const openSkill = (skill: TeachingSkill) => {
    setSelected(skill);
    const initial: Record<string, string | number> = {};
    for (const field of skill.inputs) {
      initial[field.key] = field.default ?? '';
    }
    setValues(initial);
    setOutput('');
    setCitations([]);
    setRunId('');
    setWorkId('');
    setArtifactName('');
    setError('');
    setTokens(0);
    setCopied(false);
    setContract(null);
    setUploading(false);
    setGenerating(false);
    setSpecDraft(null);
    setSceneOpen(false);
    setOcrBusy(false);
    setOcrStatus('');
  };

  const closeDrawer = () => {
    if (running) {
      abortRef.current?.abort();
      setRunning(false);
    }
    setSelected(null);
  };

  const run = async () => {
    if (!selected) return;
    const missing = selected.inputs.find((field) => field.required && !String(values[field.key] ?? '').trim());
    if (missing) {
      message.warning(`请填写「${missing.label}」`);
      return;
    }
    setRunning(true);
    setOutput('');
    setCitations([]);
    setError('');
    setRunId('');
    setWorkId('');
    setArtifactName('');
    setTokens(0);
    setCopied(false);
    setContract(null);
    setSpecDraft(null);
    setSceneOpen(false);
    const controller = new AbortController();
    abortRef.current = controller;
    let text = '';
    try {
      await api.skillStream(
        selected.id,
        values,
        (event) => {
          if (event.event === 'delta') {
            const payload = event.data as { text?: string };
            text += payload.text ?? '';
            setOutput(text);
          } else if (event.event === 'meta') {
            const payload = event.data as { run_id?: string; thread_id?: string };
            if (payload.run_id) setRunId(payload.run_id);
            if (payload.thread_id) setWorkId(payload.thread_id);
          } else if (event.event === 'sources') {
            const payload = event.data as {
              citations?: { index: number; title: string; chunk_id: string; page?: number; seq?: number }[];
            };
            setCitations(payload.citations ?? []);
          } else if (event.event === 'usage') {
            const payload = event.data as { total_tokens?: number };
            if (payload.total_tokens) setTokens(payload.total_tokens);
          } else if (event.event === 'awaiting_client') {
            const payload = event.data as { run_id?: string; thread_id?: string; artifact_contract?: ArtifactContract; spec?: unknown };
            if (payload.artifact_contract) setContract(payload.artifact_contract);
            if (payload.run_id) setRunId(payload.run_id);
            if (payload.thread_id) setWorkId(payload.thread_id);
            if (payload.spec) setSpecDraft(payload.spec);
          } else if (event.event === 'done') {
            const payload = event.data as { run_id?: string; thread_id?: string; filename?: string };
            if (payload.run_id) setRunId(payload.run_id);
            if (payload.thread_id) setWorkId(payload.thread_id);
            if (payload.filename) setArtifactName(payload.filename);
          } else if (event.event === 'error') {
            const payload = event.data as { message?: string; code?: string };
            setError(payload.message ?? payload.code ?? '运行失败');
          }
        },
        controller.signal,
      );
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setError((err as Error).message);
      }
    } finally {
      setRunning(false);
      abortRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ['skill-runs'] });
      void queryClient.invalidateQueries({ queryKey: ['skill-works'] });
      void queryClient.invalidateQueries({ queryKey: ['skills'] });
    }
  };

  const download = async () => {
    if (!runId) return;
    try {
      const blob = await api.downloadSkillArtifact(runId);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = artifactName || `${selected?.name ?? 'skill'}.md`;
      anchor.rel = 'noopener';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      // Revoking in the same tick can cancel the download in some browsers.
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (err) {
      message.error((err as Error).message);
    }
  };

  const uploadArtifact = async (file: File, role: 'primary' | 'zip' = 'primary') => {
    if (!runId || !contract) return null;
    if (file.size > contract.max_bytes) {
      message.error(`文件 ${(file.size / 1048576).toFixed(1)} MiB 超过合同上限 ${(contract.max_bytes / 1048576).toFixed(1)} MiB`);
      return null;
    }
    setUploading(true);
    try {
      const stored = await api.uploadSkillArtifact(runId, file, { role });
      setArtifactName(stored.filename);
      return stored;
    } catch (err) {
      message.error((err as Error).message);
      return null;
    } finally {
      setUploading(false);
    }
  };

  const completeRun = async () => {
    if (!runId) return;
    await api.completeSkillRun(runId, { status: 'succeeded', output });
    void queryClient.invalidateQueries({ queryKey: ['skill-runs'] });
    void queryClient.invalidateQueries({ queryKey: ['skill-works'] });
    void queryClient.invalidateQueries({ queryKey: ['skill-work'] });
  };

  const uploadClientArtifact = async (file: File) => {
    const stored = await uploadArtifact(file, 'primary');
    if (!stored) return;
    await completeRun();
    message.success(`已保存 ${stored.filename}（SHA-256 校验通过）`);
  };

  const uploadTemplate = async () => {
    if (!templateFile) {
      message.warning('请选择 .pptx 模板文件');
      return;
    }
    if (!templateName.trim()) {
      message.warning('请填写模板名称');
      return;
    }
    setTemplateUploading(true);
    try {
      const stored = await api.uploadDeckTemplate(templateFile, {
        name: templateName.trim(),
        source: templateSource.trim(),
        license: templateLicense.trim(),
      });
      await queryClient.invalidateQueries({ queryKey: ['deck-templates'] });
      setValues((prev) => ({ ...prev, template: stored.template.id }));
      setTemplateModalOpen(false);
      setTemplateFile(null);
      setTemplateName('');
      setTemplateSource('');
      setTemplateLicense('');
      message.success(`模板「${stored.template.name}」已上传，可直接套用`);
    } catch (err) {
      message.error((err as Error).message);
    } finally {
      setTemplateUploading(false);
    }
  };

  const removeTemplate = async (item: DeckTemplate) => {
    try {
      await api.deleteDeckTemplate(item.id);
      await queryClient.invalidateQueries({ queryKey: ['deck-templates'] });
      if (String(values.template ?? '') === item.id) {
        setValues((prev) => ({ ...prev, template: '' }));
      }
      message.success(`模板「${item.name}」已删除`);
    } catch (err) {
      message.error((err as Error).message);
    }
  };

  // tc-09 (and any markdown skill) renders a real .docx locally. The heavy
  // docx library only loads when the teacher actually asks for the file.
  const generateDocx = async () => {
    if (!runId || !contract || !selected || !output.trim()) return;
    setGenerating(true);
    try {
      const { renderMarkdownDocx, docxFilename } = await import('@edu-kb/shared/skills-docx');
      const heading = output
        .split(/\r?\n/)
        .map((line) => line.trim())
        .find((line) => line.startsWith('# '));
      const title = heading ? heading.slice(2).trim() : selected.name;
      const blob = await renderMarkdownDocx(output, title);
      if (blob.size > contract.max_bytes) {
        message.error(`生成的 DOCX 为 ${(blob.size / 1048576).toFixed(1)} MiB，超过合同上限`);
        return;
      }
      const file = new File([blob], docxFilename(title), {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      });
      await uploadClientArtifact(file);
    } catch (err) {
      message.error(`本机渲染失败：${(err as Error).message}`);
    } finally {
      setGenerating(false);
    }
  };

  // tc-06: the server sends a DeckSpec; pptxgenjs builds the editable .pptx
  // locally. parseDeckSpec rejects anything outside the contract before a
  // slide is drawn.
  const generatePptx = async () => {
    if (!runId || !contract || !selected || !specDraft) return;
    setGenerating(true);
    try {
      const { parseDeckSpec } = await import('@edu-kb/shared/skills');
      const deck = parseDeckSpec(specDraft);
      const { renderDeckPptx, pptxFilename } = await import('@edu-kb/shared/skills-pptx');
      const blob = await renderDeckPptx(deck);
      if (blob.size > contract.max_bytes) {
        message.error(`生成的 PPTX 为 ${(blob.size / 1048576).toFixed(1)} MiB，超过合同上限`);
        return;
      }
      const file = new File([blob], pptxFilename(deck.title), {
        type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      });
      await uploadClientArtifact(file);
    } catch (err) {
      message.error(`课件渲染失败：${(err as Error).message}`);
    } finally {
      setGenerating(false);
    }
  };

  // tc-21/tc-22: SceneSpec is validated by zod, rendered with three.js and
  // exported as GLB locally.
  const generateGlb = async () => {
    if (!runId || !contract || !selected || !specDraft) return;
    setGenerating(true);
    try {
      const { renderSceneGlb, sceneFilename } = await import('@edu-kb/shared/skills-three');
      const { parseSceneSpec } = await import('@edu-kb/shared/skills');
      const scene = parseSceneSpec(specDraft);
      const blob = await renderSceneGlb(scene);
      if (blob.size > contract.max_bytes) {
        message.error(`生成的 GLB 为 ${(blob.size / 1048576).toFixed(1)} MiB，超过合同上限`);
        return;
      }
      const file = new File([blob], sceneFilename(scene.title, 'glb'), { type: 'model/gltf-binary' });
      await uploadClientArtifact(file);
    } catch (err) {
      message.error(`3D 导出失败：${(err as Error).message}`);
    } finally {
      setGenerating(false);
    }
  };

  // tc-21/tc-22: one click packages scene.json + model.glb + poster.png + README
  // into a ZIP (fflate) and uploads both the GLB (primary) and the ZIP.
  const generateScenePackage = async () => {
    if (!runId || !contract || !selected || !specDraft) return;
    setGenerating(true);
    try {
      const { renderSceneGlb, renderScenePoster, sceneFilename } = await import('@edu-kb/shared/skills-three');
      const { renderSceneZip, sceneZipFilename } = await import('@edu-kb/shared/skills-zip');
      const { parseSceneSpec } = await import('@edu-kb/shared/skills');
      const scene = parseSceneSpec(specDraft);
      const glb = await renderSceneGlb(scene);
      const poster = await renderScenePoster(scene).catch(() => undefined);
      const zip = await renderSceneZip({ scene, glb, poster });
      if (glb.size > contract.max_bytes || zip.size > contract.max_bytes) {
        message.error(`课件包 ${(zip.size / 1048576).toFixed(1)} MiB 超过合同上限`);
        return;
      }
      const glbFile = new File([glb], sceneFilename(scene.title, 'glb'), { type: 'model/gltf-binary' });
      const zipFile = new File([zip], sceneZipFilename(scene.title), { type: 'application/zip' });
      const primary = await uploadArtifact(glbFile, 'primary');
      if (!primary) return;
      const packaged = await uploadArtifact(zipFile, 'zip');
      await completeRun();
      if (packaged) message.success('课件包已生成并保存（含 scene.json、GLB、海报与说明）');
      else message.warning('GLB 已保存，但课件包 ZIP 上传失败');
    } catch (err) {
      message.error(`课件包生成失败：${(err as Error).message}`);
    } finally {
      setGenerating(false);
    }
  };

  // Exam papers often carry score tables; SheetJS exports them locally.
  const generateXlsx = async () => {
    if (!runId || !contract || !selected || !output.trim()) return;
    setGenerating(true);
    try {
      const { renderMarkdownXlsx, xlsxFilename } = await import('@edu-kb/shared/skills-xlsx');
      const title = output
        .split(/\r?\n/)
        .map((line) => line.trim())
        .find((line) => line.startsWith('# '));
      const cleanTitle = title ? title.slice(2).trim() : selected.name;
      const blob = await renderMarkdownXlsx(output, cleanTitle);
      if (blob.size > contract.max_bytes) {
        message.error(`生成的 XLSX 超过合同上限`);
        return;
      }
      const file = new File([blob], xlsxFilename(`${cleanTitle}-表格`), {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      await uploadClientArtifact(file);
    } catch (err) {
      message.error(`表格导出失败：${(err as Error).message}`);
    } finally {
      setGenerating(false);
    }
  };

  // tc-24: the CSV stays in the browser; Rasch estimation and the report
  // workbook are produced locally.
  const generateRasch = async () => {
    if (!runId || !contract || !selected || !specDraft) return;
    const csv = (specDraft as { csv?: unknown }).csv;
    if (typeof csv !== 'string' || !csv.trim()) return;
    const className = String((specDraft as { class_name?: unknown }).class_name ?? '');
    setGenerating(true);
    try {
      const { parseAnswerCsv, estimateRasch, raschMarkdown, renderRaschXlsx, raschFilename } = await import(
        '@edu-kb/shared/skills-rasch'
      );
      const result = estimateRasch(parseAnswerCsv(csv));
      setOutput(raschMarkdown(result, className));
      const blob = await renderRaschXlsx(result);
      if (blob.size > contract.max_bytes) {
        message.error('生成的 XLSX 超过合同上限');
        return;
      }
      const file = new File([blob], raschFilename(className), {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      await uploadClientArtifact(file);
      message.success(`已完成 ${result.students.length} 名学生、${result.items.length} 道题的 Rasch 估计`);
    } catch (err) {
      message.error(`Rasch 计算失败：${(err as Error).message}`);
    } finally {
      setGenerating(false);
    }
  };

  // tc-20: canvas + MediaRecorder renders a silent teaching video locally.
  const generateVideo = async () => {
    if (!runId || !contract || !selected || !specDraft) return;
    const scriptSpec = specDraft as { title?: string; script?: string; resolution?: string };
    if (typeof scriptSpec.script !== 'string' || !scriptSpec.script.trim()) return;
    setGenerating(true);
    message.info('正在本机渲染视频，通常需要几十秒');
    try {
      const { buildVideoSpec, renderVideo, videoFilename } = await import('@edu-kb/shared/skills-video');
      const spec = buildVideoSpec(scriptSpec);
      const rendered = await renderVideo(spec);
      if (rendered.blob.size > contract.max_bytes) {
        message.error(`视频 ${(rendered.blob.size / 1048576).toFixed(1)} MiB 超过合同上限`);
        return;
      }
      const mime = rendered.extension === 'mp4' ? 'video/mp4' : 'video/webm';
      const file = new File([rendered.blob], videoFilename(spec.title, rendered.extension), { type: mime });
      await uploadClientArtifact(file);
      const seconds = spec.frames.reduce((sum, frame) => sum + frame.seconds, 0);
      message.success(`视频已生成并保存（${rendered.extension.toUpperCase()}，${seconds} 秒，${spec.frames.length} 个画面）`);
    } catch (err) {
      message.error(`视频渲染失败：${(err as Error).message}`);
    } finally {
      setGenerating(false);
    }
  };

  // tc-23: the browser reads the spoken script and records a presenter video.
  const generateTalking = async () => {
    if (!runId || !contract || !selected || !specDraft) return;
    const draft = specDraft as { format?: string; text?: string };
    if (selected.id !== 'tc-23') return;
    const markdown = draft.text ?? output;
    if (!markdown.trim()) return;
    setGenerating(true);
    message.info('正在本机渲染数字人视频');
    try {
      const { renderTalkingHead, talkingFilename } = await import('@edu-kb/shared/skills-talkinghead');
      const { blob, spec: videoSpec } = await renderTalkingHead(markdown, selected.name);
      if (blob.size > contract.max_bytes) {
        message.error(`视频 ${(blob.size / 1048576).toFixed(1)} MiB 超过合同上限`);
        return;
      }
      const file = new File([blob], talkingFilename(selected.name), { type: 'video/webm' });
      await uploadClientArtifact(file);
      message.success(`数字人视频已保存（${videoSpec.frames.length} 个画面）`);
    } catch (err) {
      message.error(`数字人渲染失败：${(err as Error).message}`);
    } finally {
      setGenerating(false);
    }
  };

  const abandonClientRun = async () => {
    if (!runId) return;
    try {
      await api.completeSkillRun(runId, { status: 'failed', error_code: 'E_CLIENT_ABORTED' });
      message.info('已结束本次运行');
      void queryClient.invalidateQueries({ queryKey: ['skill-runs'] });
    } catch (err) {
      message.error((err as Error).message);
    }
  };

  const copyOutput = async () => {
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      message.success('已复制到剪贴板');
      window.setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      message.error((err as Error).message);
    }
  };

  // tc-08: the course plan is split into per-lesson files and zipped locally.
  const exportCoursePackage = async () => {
    if (!selected || !output.trim()) return;
    setPackaging(true);
    try {
      const { renderCoursePackageZip } = await import('@edu-kb/shared/skills-course');
      const { blob, filename } = await renderCoursePackageZip(output, selected.name);
      downloadBlob(blob, filename);
      message.success(`已导出 ${filename}`);
    } catch (err) {
      message.error((err as Error).message);
    } finally {
      setPackaging(false);
    }
  };

  // tc-11: the photographed answer is OCR'd locally and appended to the
  // answer field; the image and its word boxes never leave the browser.
  const ocrAnswer = async (key: string, file: File) => {
    setOcrBusy(true);
    setOcrStatus('准备 OCR…');
    if (ocrPreview) URL.revokeObjectURL(ocrPreview.url);
    setOcrPreview(null);
    const objectUrl = URL.createObjectURL(file);
    try {
      const { recognizeImage } = await import('@edu-kb/shared/skills-ocr');
      const result = await recognizeImage(file, (phase, ratio) =>
        setOcrStatus(`${phase} ${Math.round(ratio * 100)}%`),
      );
      if (!result.text) {
        URL.revokeObjectURL(objectUrl);
        setOcrStatus('未识别到文字，请换更清晰的照片');
        return;
      }
      setValues((prev) => {
        const current = String(prev[key] ?? '');
        return { ...prev, [key]: current ? `${current}
${result.text}` : result.text };
      });
      setOcrPreview({
        url: objectUrl,
        width: result.width,
        height: result.height,
        confidence: result.confidence,
        boxes: result.boxes,
        text: result.text,
      });
      setOcrStatus(
        `识别完成，置信度 ${Math.round(result.confidence)}%${result.boxes.length ? `，${result.boxes.length} 个定位框` : ''}`,
      );
      message.success('已填入识别文字');
    } catch (err) {
      URL.revokeObjectURL(objectUrl);
      setOcrStatus((err as Error).message);
      message.error((err as Error).message);
    } finally {
      setOcrBusy(false);
    }
  };

  const toggleEnabled = async (enabled: boolean) => {
    if (!selected) return;
    try {
      await api.setSkillEnabled(selected.id, enabled);
      setSelected({ ...selected, enabled });
      void queryClient.invalidateQueries({ queryKey: ['skills'] });
      message.success(enabled ? '已启用' : '已停用');
    } catch (err) {
      message.error((err as Error).message);
    }
  };

  return (
    <div>
      <PageHeader
        title="教学能力"
        subtitle="备课、课堂、测评与分析，运行结果可直接下载为文档或课件"
      />

      <Card bordered={false} className="skill-toolbar">
        <div className="skill-toolbar-row">
          <div className="skill-category-chips">
            <Tag.CheckableTag checked={!category} onChange={() => setCategory('')} className="skill-chip">
              全部 <span className="skill-chip-count">{skills.length}</span>
            </Tag.CheckableTag>
            {categories.map((item) => (
              <Tag.CheckableTag
                key={item}
                checked={category === item}
                onChange={(checked: boolean) => setCategory(checked ? item : '')}
                className="skill-chip"
              >
                {item} <span className="skill-chip-count">{categoryCounts[item]}</span>
              </Tag.CheckableTag>
            ))}
          </div>
          <Input.Search
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="搜索能力、编号或关键词"
            style={{ width: 260 }}
            allowClear
          />
        </div>
        <div className="skill-toolbar-meta">
          <span>
            <ThunderboltOutlined /> 当前 {skills.filter((skill) => skill.enabled).length} 项可用
          </span>
          <span>运行记录自动留档，可在下方下载</span>
          <Button size="small" type="text" icon={<ReloadOutlined />} onClick={() => void skillsQuery.refetch()} loading={skillsQuery.isFetching}>
            刷新
          </Button>
        </div>
      </Card>

      {skillsQuery.isLoading ? (
        <Spin />
      ) : skillsQuery.isError ? (
        <Alert type="error" showIcon message={(skillsQuery.error as Error).message} />
      ) : filtered.length === 0 ? (
        <Empty description="没有匹配的能力" />
      ) : (
        <Row gutter={[16, 16]}>
          {filtered.map((skill) => (
            <Col key={skill.id} xs={24} sm={12} lg={8} xl={6}>
              <SkillCard skill={skill} onOpen={openSkill} />
            </Col>
          ))}
        </Row>
      )}

      <SectionCard
        title="最近运行"
        extra={
          <Button size="small" icon={<HistoryOutlined />} onClick={() => void runsQuery.refetch()}>
            刷新
          </Button>
        }
      >
        <List
          size="small"
          dataSource={runsQuery.data?.runs ?? []}
          locale={{ emptyText: <EmptyState description="还没有运行记录，从上方选择一个教学能力开始。" /> }}
          renderItem={(run) => {
            const skill = skills.find((item) => item.id === run.skill_id);
            return (
              <List.Item
                extra={
                  <Space size={4}>
                    {run.thread_id && (
                      <Tooltip title="浏览与继续改稿">
                        <Button
                          size="small"
                          type="text"
                          icon={<FolderOpenOutlined />}
                          onClick={() => navigate(`/works/${run.thread_id}`)}
                        >
                          打开作品
                        </Button>
                      </Tooltip>
                    )}
                    {run.artifact_id ? (
                      <Tooltip title="下载本次产物">
                        <Button
                          size="small"
                          type="text"
                          icon={<DownloadOutlined />}
                          onClick={async () => {
                            setRunId(run.id);
                            setArtifactName(skill?.artifact_name ?? '');
                            try {
                              const blob = await api.downloadSkillArtifact(run.id);
                              const url = URL.createObjectURL(blob);
                              const anchor = document.createElement('a');
                              anchor.href = url;
                              anchor.download = skill?.artifact_name || 'artifact';
                              anchor.click();
                              URL.revokeObjectURL(url);
                            } catch (err) {
                              message.error((err as Error).message);
                            }
                          }}
                        >
                          下载
                        </Button>
                      </Tooltip>
                    ) : null}
                  </Space>
                }
              >
                <List.Item.Meta
                  title={
                    <Space size={8} wrap>
                      <span>{skill?.name ?? run.skill_id}</span>
                      <Tag color={(RUN_STATUS[run.status] ?? { color: 'default' }).color}>
                        {(RUN_STATUS[run.status] ?? { label: run.status }).label}
                      </Tag>
                    </Space>
                  }
                  description={
                    <Space split="·" size={6} wrap>
                      <RelativeTime value={run.created_at} />
                      {run.tokens ? <span>{run.tokens} tokens</span> : null}
                      <span>
                        {run.status === 'succeeded' && run.output
                          ? `${run.output.length} 字`
                          : run.error_code === 'E_SKILL_RUN_FAILED'
                            ? '生成失败，可重试'
                            : run.error_code || '—'}
                      </span>
                    </Space>
                  }
                />
              </List.Item>
            );
          }}
        />
      </SectionCard>

      <Modal
        title="3D 场景预览"
        open={sceneOpen}
        onCancel={() => setSceneOpen(false)}
        footer={null}
        width={880}
        destroyOnClose
      >
        <Suspense fallback={<Spin tip="加载 three.js…" />}>
          {specDraft !== null && <ScenePreview spec={specDraft} />}
        </Suspense>
      </Modal>

      <Drawer
        title={selected ? selected.name : '教学能力'}
        width={760}
        open={Boolean(selected)}
        onClose={closeDrawer}
        destroyOnClose
        extra={
          selected && canAdmin ? (
            <Space>
              <Typography.Text type="secondary">启用</Typography.Text>
              <Switch checked={selected.enabled} onChange={toggleEnabled} />
            </Space>
          ) : null
        }
      >
        {selected && (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <Space wrap>
              <Tag>{selected.fr}</Tag>
              <Tag color={CATEGORY_COLORS[selected.category] ?? 'default'}>{selected.category}</Tag>
              <Tag>{MODE_LABELS[selected.mode] ?? selected.mode}</Tag>
              {selected.outputs.map((output) => (
                <Tag key={output} color="blue">
                  {output}
                </Tag>
              ))}
            </Space>
            <Typography.Text type="secondary">{selected.summary}</Typography.Text>

            {selected.id === 'tc-06' && (
              <SectionCard title="套用模板">
                <Space direction="vertical" size={10} style={{ width: '100%' }}>
                  <Select
                    allowClear
                    value={String(values.template ?? '') || undefined}
                    loading={templatesQuery.isLoading}
                    placeholder="不选则从零生成（浏览器本地渲染）"
                    options={deckTemplates.map((item) => ({
                      value: item.id,
                      label: `${item.name}${item.builtin ? ' · 内置' : ' · 本租户上传'}`,
                    }))}
                    onChange={(next) => setValues((prev) => ({ ...prev, template: next ?? '' }))}
                  />
                  {chosenTemplate ? (
                    <Typography.Text type="secondary">
                      {chosenTemplate.description || '已选择模板'} · 来源：{chosenTemplate.source || '未填写'} · 许可：
                      {chosenTemplate.license || '未填写'}
                    </Typography.Text>
                  ) : (
                    <Alert
                      type="info"
                      showIcon
                      message="未选择模板时仍由浏览器按大纲生成本地文件"
                      description="模型自动扩展、知识库引用与练习页开关仅在选模板后生效。"
                    />
                  )}
                  <Space wrap>
                    <Button icon={<UploadOutlined />} onClick={() => setTemplateModalOpen(true)}>
                      上传 .pptx 模板
                    </Button>
                    <Typography.Text type="secondary">内置模板随系统发布；上传模板仅本租户可见。</Typography.Text>
                  </Space>
                  {deckTemplates.some((item) => !item.builtin) && (
                    <Space wrap>
                      {deckTemplates
                        .filter((item) => !item.builtin)
                        .map((item) => (
                          <Tag
                            key={item.id}
                            closable
                            onClose={(event) => {
                              event.preventDefault();
                              void removeTemplate(item);
                            }}
                          >
                            {item.name}
                          </Tag>
                        ))}
                    </Space>
                  )}
                </Space>
              </SectionCard>
            )}

            <SectionCard title="输入">
              <Space direction="vertical" size={12} style={{ width: '100%' }}>
                {selected.inputs.map((field) =>
                  field.type === 'template' ? null : (
                  <div key={field.key}>
                    <Typography.Text strong>
                      {field.label}
                      {field.required && <Typography.Text type="danger"> *</Typography.Text>}
                    </Typography.Text>
                    <div style={{ marginTop: 4 }}>
                      <SkillFormField
                        field={field}
                        value={values[field.key]}
                        onChange={(value) => setValues((prev) => ({ ...prev, [field.key]: value ?? '' }))}
                      />
                      {field.help && (
                        <Typography.Text type="secondary" style={{ display: 'block', marginTop: 2 }}>
                          {field.help}
                        </Typography.Text>
                      )}
                      {selected.id === 'tc-11' && field.key === 'answer' && (
                        <div style={{ marginTop: 6 }}>
                          <Upload
                            accept="image/png,image/jpeg,image/webp,image/bmp"
                            showUploadList={false}
                            beforeUpload={(file) => {
                              void ocrAnswer(field.key, file);
                              return false;
                            }}
                          >
                            <Button size="small" icon={<ScanOutlined />} loading={ocrBusy}>
                              识别答题照片填入
                            </Button>
                          </Upload>
                          {ocrStatus && (
                            <Typography.Text type="secondary" style={{ marginLeft: 8 }}>
                              {ocrStatus}
                            </Typography.Text>
                          )}
                          {ocrPreview && (
                            <div style={{ marginTop: 8 }}>
                              <OcrAnswerOverlay preview={ocrPreview} />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  ),
                )}
              </Space>
            </SectionCard>

            {selected.id === 'tc-16' && (
              <Suspense fallback={null}>
                <VotePanel
                  expected={
                    typeof values.class_size === 'number'
                      ? values.class_size
                      : Number(values.class_size) > 0
                        ? Number(values.class_size)
                        : undefined
                  }
                />
              </Suspense>
            )}

            <Space>
              <Button
                type="primary"
                icon={<PlayCircleOutlined />}
                onClick={run}
                loading={running}
                disabled={!selected.enabled}
              >
                {running ? '生成中' : '运行'}
              </Button>
              {running && (
                <Button
                  danger
                  onClick={() => {
                    abortRef.current?.abort();
                    setRunning(false);
                  }}
                >
                  停止
                </Button>
              )}
              {runId && artifactName && (
                <Button icon={<DownloadOutlined />} onClick={download}>
                  下载 {artifactName}
                </Button>
              )}
            </Space>
            {!running && !runId && (
              <Typography.Text type="secondary" className="skill-run-tip">
                本地引擎即时返回；大模型与校本检索通常 10 秒到 2 分钟，生成期间可随时停止。
              </Typography.Text>
            )}
            {contract && (
              <Alert
                type="info"
                showIcon
                message="该能力在你的浏览器中渲染，服务端只校验结果"
                description={`允许格式：${contract.formats.join(' / ')}；单文件上限 ${(contract.max_bytes / 1048576).toFixed(1)} MiB。渲染完成后上传，服务端会核对 SHA-256 与扩展名。`}
                action={
                  <Space direction="vertical">
                    {(contract.formats.includes('glb') || contract.formats.includes('gltf')) && specDraft !== null && (
                      <Space>
                        <Button icon={<ExperimentOutlined />} onClick={() => setSceneOpen(true)}>
                          预览 3D
                        </Button>
                        <Button
                          type="primary"
                          icon={<DownloadOutlined />}
                          loading={generating}
                          disabled={uploading}
                          onClick={generateGlb}
                        >
                          导出 GLB 并上传
                        </Button>
                        <Button
                          icon={<DownloadOutlined />}
                          loading={generating}
                          disabled={uploading}
                          onClick={generateScenePackage}
                        >
                          导出课件包 ZIP
                        </Button>
                      </Space>
                    )}
                    {contract.formats.includes('pptx') && specDraft !== null && (
                      <Button
                        type="primary"
                        icon={<ExperimentOutlined />}
                        loading={generating}
                        disabled={uploading}
                        onClick={generatePptx}
                      >
                        在本机生成 PPTX
                      </Button>
                    )}
                    {(contract.formats.includes('webm') || contract.formats.includes('wav')) &&
                      selected.id === 'tc-23' &&
                      specDraft !== null && (
                        <Button
                          type="primary"
                          icon={<ExperimentOutlined />}
                          loading={generating}
                          disabled={uploading}
                          onClick={generateTalking}
                        >
                          本机生成数字人视频
                        </Button>
                      )}
                    {(contract.formats.includes('webm') || contract.formats.includes('mp4')) &&
                      specDraft !== null &&
                      typeof (specDraft as { script?: unknown }).script === 'string' && (
                        <Button
                          type="primary"
                          icon={<ExperimentOutlined />}
                          loading={generating}
                          disabled={uploading}
                          onClick={generateVideo}
                        >
                          本机渲染视频
                        </Button>
                      )}
                    {contract.formats.includes('xlsx') &&
                      specDraft !== null &&
                      typeof (specDraft as { csv?: unknown }).csv === 'string' && (
                        <Button
                          type="primary"
                          icon={<ExperimentOutlined />}
                          loading={generating}
                          disabled={uploading}
                          onClick={generateRasch}
                        >
                          本机估计 Rasch 并导出
                        </Button>
                      )}
                    {contract.formats.includes('xlsx') && output.trim() && (
                      <Button
                        icon={<DownloadOutlined />}
                        loading={generating}
                        disabled={uploading}
                        onClick={generateXlsx}
                      >
                        导出表格 XLSX
                      </Button>
                    )}
                    {contract.formats.includes('docx') && output.trim() && (
                      <Button
                        type="primary"
                        icon={<ExperimentOutlined />}
                        loading={generating}
                        disabled={uploading}
                        onClick={generateDocx}
                      >
                        在本机生成 DOCX
                      </Button>
                    )}
                    <Upload
                      accept={contract.formats.map((format) => `.${format}`).join(',')}
                      showUploadList={false}
                      beforeUpload={(file) => {
                        void uploadClientArtifact(file);
                        return false;
                      }}
                    >
                      <Button icon={<UploadOutlined />} loading={uploading}>
                        {artifactName ? '重新上传' : '上传产物'}
                      </Button>
                    </Upload>
                    <Button size="small" type="text" onClick={abandonClientRun}>
                      放弃本次
                    </Button>
                  </Space>
                }
              />
            )}
            {runId && (
              <Space split="·" className="skill-run-meta">
                <span>运行 {runId}</span>
                {tokens > 0 && <span>{tokens} tokens</span>}
                <span>结果已保存到「最近运行」</span>
              </Space>
            )}

            {error && <Alert type="error" showIcon message={error} />}
            {!selected.enabled && <Alert type="warning" showIcon message="该能力在本租户已停用，请先启用。" />}

            {(output || running) && (
              <SectionCard
                title="产物预览"
                extra={
                  <Space>
                    {selected.id === 'tc-08' && output.trim() && (
                      <Button
                        size="small"
                        icon={<DownloadOutlined />}
                        loading={packaging}
                        onClick={() => void exportCoursePackage()}
                      >
                        导出课程包 ZIP
                      </Button>
                    )}
                    {output && (
                      <Button
                        size="small"
                        type="text"
                        icon={copied ? <CheckOutlined /> : <CopyOutlined />}
                        onClick={copyOutput}
                      >
                        {copied ? '已复制' : '复制全文'}
                      </Button>
                    )}
                    <ExperimentOutlined />
                  </Space>
                }
              >
                {running && !output ? (
                  <Space>
                    <Spin size="small" />
                    <Typography.Text type="secondary">正在生成，首 token 可能需要几秒…</Typography.Text>
                  </Space>
                ) : (
                  <div className="skill-output">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{output}</ReactMarkdown>
                  </div>
                )}
              </SectionCard>
            )}

            {workId && !running && (
              <SectionCard
                title="作品工作台"
                extra={
                  <Button size="small" onClick={() => navigate(`/works/${workId}`)}>
                    在作品页打开
                  </Button>
                }
              >
                <SkillWorkbench workId={workId} compact />
              </SectionCard>
            )}

            {output.trim() && ['tc-11', 'tc-12', 'tc-13'].includes(selected.id) && (
              <Suspense fallback={null}>
                <GradingPanel
                  source={output}
                  fullScore={String(values.full_score ?? '')}
                  title={`${selected.name}评分表`}
                />
              </Suspense>
            )}

            {citations.length > 0 && (
              <SectionCard title="引用来源">
                <List
                  size="small"
                  dataSource={citations}
                  renderItem={(citation) => (
                    <List.Item>
                      [{citation.index}] {citation.title}
                      {citation.page ? `（第 ${citation.page} 页）` : ''}（chunk {citation.chunk_id}）
                    </List.Item>
                  )}
                />
              </SectionCard>
            )}
          </Space>
        )}
      </Drawer>

      <Modal
        title="上传 PPT 模板"
        open={templateModalOpen}
        okText="上传并套用"
        cancelText="取消"
        confirmLoading={templateUploading}
        onOk={() => void uploadTemplate()}
        onCancel={() => {
          if (!templateUploading) setTemplateModalOpen(false);
        }}
      >
        <Space direction="vertical" size={12} style={{ width: '100%' }}>
          <Upload
            accept=".pptx"
            maxCount={1}
            beforeUpload={(file) => {
              setTemplateFile(file);
              if (!templateName.trim()) setTemplateName(file.name.replace(/\.[^.]+$/, ''));
              return false;
            }}
            onRemove={() => setTemplateFile(null)}
          >
            <Button icon={<UploadOutlined />}>选择 .pptx 文件</Button>
          </Upload>
          <Input
            placeholder="模板名称（如：学校公开课模板）"
            value={templateName}
            maxLength={120}
            onChange={(event) => setTemplateName(event.target.value)}
          />
          <Input
            placeholder="来源（如：某开源仓库 / 学校提供）"
            value={templateSource}
            maxLength={200}
            onChange={(event) => setTemplateSource(event.target.value)}
          />
          <Input
            placeholder="许可证（如 MIT / Apache-2.0 / 校内授权）"
            value={templateLicense}
            maxLength={120}
            onChange={(event) => setTemplateLicense(event.target.value)}
          />
          <Typography.Text type="secondary">
            请确认所选模板许可允许你的使用场景；系统会记录来源与许可，模板仅本租户可见。
          </Typography.Text>
        </Space>
      </Modal>
    </div>
  );
}
