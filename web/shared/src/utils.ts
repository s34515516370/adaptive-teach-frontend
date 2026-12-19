import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/zh-cn';

dayjs.extend(relativeTime);
dayjs.locale('zh-cn');

export function formatBytes(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let n = value;
  let i = 0;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i += 1;
  }
  return `${n >= 10 || i === 0 ? n.toFixed(0) : n.toFixed(1)} ${units[i]}`;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('zh-CN').format(value ?? 0);
}

export function formatDate(value?: string): string {
  if (!value) return '-';
  return dayjs(value).format('YYYY-MM-DD HH:mm');
}

export function fromNow(value?: string): string {
  if (!value) return '-';
  return dayjs(value).fromNow();
}

export function truncate(text: string, max = 80): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max)}…`;
}

export interface StatusMeta {
  text: string;
  color: string;
}

const STATUS: Record<string, StatusMeta> = {
  ready: { text: '已就绪', color: 'green' },
  parsing: { text: '解析中', color: 'blue' },
  pending_upload: { text: '待上传', color: 'gold' },
  uploaded: { text: '已上传', color: 'default' },
  failed: { text: '失败', color: 'red' },
  deleted: { text: '已删除', color: 'default' },
  queued: { text: '排队中', color: 'gold' },
  running: { text: '运行中', color: 'processing' },
  completed: { text: '已完成', color: 'green' },
  dead: { text: '死信', color: 'red' },
  done: { text: '完成', color: 'green' },
  pending: { text: '等待', color: 'default' },
  active: { text: '启用', color: 'green' },
  invited: { text: '待激活', color: 'gold' },
  disabled: { text: '停用', color: 'default' },
  local: { text: '本地', color: 'blue' },
  cloud: { text: '云端', color: 'orange' },
};

export function statusMeta(status: string): StatusMeta {
  return STATUS[status] ?? { text: status || '-', color: 'default' };
}

const ROLE_LABELS: Record<string, string> = {
  'platform-admin': '平台管理员',
  'tenant-admin': '租户管理员',
  'content-admin': '内容管理员',
  teacher: '教师',
  student: '学生',
  auditor: '审计员',
};

export function roleLabel(role: string): string {
  return ROLE_LABELS[role] ?? role;
}

export function mimeLabel(mime: string): string {
  if (mime.includes('pdf')) return 'PDF';
  if (mime.includes('word') || mime.includes('docx')) return 'Word';
  if (mime.includes('sheet') || mime.includes('xlsx')) return 'Excel';
  if (mime.includes('presentation') || mime.includes('pptx')) return 'PPT';
  if (mime.includes('markdown')) return 'Markdown';
  if (mime.includes('text')) return '文本';
  return '文件';
}

export function scorePercent(score: number): string {
  return `${Math.round(score * 100)}%`;
}

export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
