import { useEffect, useRef, useState } from 'react';
import { Alert, Button, Space, Spin, Typography } from 'antd';
import { DownOutlined, UpOutlined } from '@ant-design/icons';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import { renderAsync } from 'docx-preview';
import * as XLSX from 'xlsx';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;

type Kind = 'pdf' | 'docx' | 'xlsx' | 'image' | 'text' | 'unsupported';

function kindOf(mime: string, title: string): Kind {
  const m = mime.toLowerCase();
  const ext = title.split('.').pop()?.toLowerCase() ?? '';
  if (m.includes('pdf') || ext === 'pdf') return 'pdf';
  if (m.includes('wordprocessingml') || ext === 'docx') return 'docx';
  if (m.includes('spreadsheetml') || ext === 'xlsx' || ext === 'xls') return 'xlsx';
  if (m.startsWith('image/')) return 'image';
  if (m.startsWith('text/') || ['md', 'markdown', 'txt', 'csv', 'json'].includes(ext)) return 'text';
  return 'unsupported';
}

/**
 * Read-only in-browser preview. Heavy renderers live in this lazy chunk only;
 * unsupported formats fall back to a download link instead of a blank pane.
 */
export default function DocumentPreview({ url, mime, title }: { url: string; mime: string; title: string }) {
  const kind = kindOf(mime, title);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [pages, setPages] = useState<number>(1);
  const [page, setPage] = useState(1);
  const docxRef = useRef<HTMLDivElement>(null);
  const [sheets, setSheets] = useState<{ name: string; html: string }[]>([]);
  const [text, setText] = useState('');

  useEffect(() => {
    let cancelled = false;
    setError(null);
    setLoading(true);
    setSheets([]);
    setText('');
    setPage(1);

    async function load() {
      if (kind === 'pdf' || kind === 'image' || kind === 'unsupported') {
        if (!cancelled) setLoading(false);
        return;
      }
      try {
        const response = await fetch(url, { credentials: 'omit' });
        if (!response.ok) throw new Error(`原文读取失败（HTTP ${response.status}）`);
        if (kind === 'text') {
          const body = await response.text();
          if (!cancelled) setText(body);
        } else if (kind === 'docx') {
          const buffer = await response.arrayBuffer();
          if (docxRef.current) {
            await renderAsync(buffer, docxRef.current, undefined, {
              className: 'docx',
              inWrapper: true,
              ignoreWidth: false,
              breakPages: true,
            });
          }
        } else if (kind === 'xlsx') {
          const buffer = await response.arrayBuffer();
          const workbook = XLSX.read(buffer, { type: 'array' });
          const rendered = workbook.SheetNames.map((name) => ({
            name,
            html: XLSX.utils.sheet_to_html(workbook.Sheets[name], { editable: false }),
          }));
          if (!cancelled) setSheets(rendered);
        }
      } catch (reason) {
        if (!cancelled) setError((reason as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [kind, url]);

  if (kind === 'unsupported') {
    return (
      <Alert
        type="info"
        showIcon
        message="该格式暂不支持内嵌预览"
        description={
          <Space direction="vertical">
            <Typography.Text type="secondary">PPTX、旧版 Office、压缩包等格式请下载后本地打开。</Typography.Text>
            <Button href={url} target="_blank" rel="noopener noreferrer">
              下载原文
            </Button>
          </Space>
        }
      />
    );
  }

  if (error) {
    return <Alert type="warning" showIcon message="预览失败" description={error} />;
  }

  if (loading && kind !== 'pdf' && kind !== 'image') {
    return (
      <div className="document-preview-loading">
        <Spin />
        <span>正在解析原文…</span>
      </div>
    );
  }

  return (
    <div className="document-preview">
      {kind === 'pdf' ? (
        <>
          <Space className="document-preview-toolbar" size="small">
            <Button size="small" icon={<UpOutlined />} disabled={page <= 1} onClick={() => setPage((value) => value - 1)} aria-label="上一页" />
            <span>
              {page} / {pages}
            </span>
            <Button
              size="small"
              icon={<DownOutlined />}
              disabled={page >= pages}
              onClick={() => setPage((value) => value + 1)}
              aria-label="下一页"
            />
          </Space>
          <Document
            file={url}
            onLoadSuccess={(info) => {
              setPages(info.numPages);
              setLoading(false);
            }}
            onLoadError={(reason) => setError(reason.message)}
            loading={<div className="document-preview-loading"><Spin /></div>}
          >
            <Page pageNumber={page} width={Math.min(820, window.innerWidth - 80)} renderTextLayer renderAnnotationLayer />
          </Document>
        </>
      ) : null}
      {kind === 'docx' ? <div ref={docxRef} className="document-preview-docx" /> : null}
      {kind === 'xlsx' ? (
        <div className="document-preview-xlsx">
          {sheets.map((sheet) => (
            <div key={sheet.name} className="document-preview-sheet">
              <Typography.Text strong>{sheet.name}</Typography.Text>
              <div dangerouslySetInnerHTML={{ __html: sheet.html }} />
            </div>
          ))}
        </div>
      ) : null}
      {kind === 'image' ? <img src={url} alt={title} className="document-preview-image" /> : null}
      {kind === 'text' ? <pre className="document-preview-text">{text}</pre> : null}
    </div>
  );
}
