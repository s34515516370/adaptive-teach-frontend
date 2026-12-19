import { Tooltip } from 'antd';
import { formatDate, fromNow } from '../utils';

export function RelativeTime({ value }: { value?: string }) {
  if (!value) return <>-</>;
  return (
    <Tooltip title={formatDate(value)}>
      <span>{fromNow(value)}</span>
    </Tooltip>
  );
}
