import { Tag } from 'antd';
import { statusMeta } from '../utils';

export function StatusTag({ status }: { status: string }) {
  const meta = statusMeta(status);
  return <Tag color={meta.color}>{meta.text}</Tag>;
}
