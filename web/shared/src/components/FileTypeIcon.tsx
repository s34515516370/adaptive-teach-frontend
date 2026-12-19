import {
  FileExcelOutlined,
  FileMarkdownOutlined,
  FilePdfOutlined,
  FilePptOutlined,
  FileTextOutlined,
  FileWordOutlined,
} from '@ant-design/icons';
import type { ReactNode } from 'react';

export function FileTypeIcon({ mime, size = 18 }: { mime: string; size?: number }): ReactNode {
  const style = { fontSize: size };
  if (mime.includes('pdf')) return <FilePdfOutlined style={{ ...style, color: '#cf1322' }} />;
  if (mime.includes('word') || mime.includes('docx'))
    return <FileWordOutlined style={{ ...style, color: '#1677ff' }} />;
  if (mime.includes('sheet') || mime.includes('xlsx'))
    return <FileExcelOutlined style={{ ...style, color: '#389e0d' }} />;
  if (mime.includes('presentation') || mime.includes('pptx'))
    return <FilePptOutlined style={{ ...style, color: '#d46b08' }} />;
  if (mime.includes('markdown'))
    return <FileMarkdownOutlined style={{ ...style, color: '#531dab' }} />;
  return <FileTextOutlined style={{ ...style, color: '#595959' }} />;
}
