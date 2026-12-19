import { useEffect, useMemo, useState } from 'react';
import { Alert, Button, InputNumber, Space, Table, Tag, Typography, message } from 'antd';
import { DownloadOutlined, ReloadOutlined } from '@ant-design/icons';
import { SectionCard } from '@edu-kb/shared';
import { renderGradingXlsx, summarizeGrading, summarizeRows } from '@edu-kb/shared/skills-grading';
import type { GradingRow } from '@edu-kb/shared/skills-grading';
import { downloadBlob } from '../utils/files';

/**
 * Recomputes the rubric table the model returned (tc-11/12/13). Scores are
 * editable locally, totals and the grade band follow instantly, and the sheet
 * is exported as XLSX without another model call or server round trip.
 */
export default function GradingPanel({
  source,
  fullScore,
  title,
}: {
  source: string;
  fullScore: string | number;
  title: string;
}) {
  const base = useMemo(() => summarizeGrading(source, fullScore), [source, fullScore]);
  const [adjusted, setAdjusted] = useState<Record<number, number | null>>({});
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    setAdjusted({});
  }, [source, fullScore]);

  const summary = useMemo(() => {
    if (!base.found) return base;
    const rows: GradingRow[] = base.rows.map((row) => ({
      ...row,
      score: Object.prototype.hasOwnProperty.call(adjusted, row.index) ? adjusted[row.index] : row.score,
    }));
    const next = summarizeRows(rows, base.fullScore);
    next.sourceTableRows = base.sourceTableRows;
    return next;
  }, [base, adjusted]);

  const exportXlsx = async () => {
    setExporting(true);
    try {
      const blob = await renderGradingXlsx(summary, title);
      downloadBlob(blob, `${title}.xlsx`);
      message.success('评分表已导出');
    } catch (err) {
      message.error((err as Error).message);
    } finally {
      setExporting(false);
    }
  };

  if (!base.found) {
    return (
      <SectionCard title="评分表重算">
        <Alert
          type="info"
          showIcon
          message="未找到可计算的评分表"
          description={base.warnings[0]}
        />
      </SectionCard>
    );
  }

  return (
    <SectionCard
      title="评分表重算"
      extra={
        <Space>
          {Object.keys(adjusted).length > 0 && (
            <Button size="small" icon={<ReloadOutlined />} onClick={() => setAdjusted({})}>
              重置调整
            </Button>
          )}
          <Button
            size="small"
            type="primary"
            icon={<DownloadOutlined />}
            loading={exporting}
            onClick={() => void exportXlsx()}
          >
            导出评分表 XLSX
          </Button>
        </Space>
      }
    >
      <Space direction="vertical" size={12} style={{ width: '100%' }}>
        <Space wrap size={8}>
          <Typography.Text strong style={{ fontSize: 20 }}>
            {summary.total}
          </Typography.Text>
          <Typography.Text type="secondary">
            {summary.fullScore !== null ? `/ ${summary.fullScore} 分` : '分（未设满分）'}
          </Typography.Text>
          {summary.percent !== null && <Tag color="blue">{summary.percent}%</Tag>}
          {summary.band && (
            <Tag color={summary.band === '优秀' ? 'green' : summary.band === '良好' ? 'blue' : summary.band === '及格' ? 'orange' : 'red'}>
              {summary.band}
            </Tag>
          )}
          {summary.missing > 0 && <Tag color="orange">{summary.missing} 项缺分按 0 计</Tag>}
        </Space>

        {summary.warnings.length > 0 && (
          <Alert
            type="warning"
            showIcon
            message="计算提示"
            description={
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {summary.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            }
          />
        )}

        <Table<GradingRow>
          size="small"
          pagination={false}
          rowKey="index"
          dataSource={summary.rows}
          columns={[
            { title: '分项', dataIndex: 'label', width: 180 },
            {
              title: '得分',
              dataIndex: 'score',
              width: 120,
              render: (_, row) => (
                <InputNumber
                  size="small"
                  min={0}
                  max={row.max ?? undefined}
                  step={0.5}
                  value={row.score}
                  onChange={(value) =>
                    setAdjusted((prev) => ({ ...prev, [row.index]: value === null ? null : Number(value) }))
                  }
                  style={{ width: 84 }}
                />
              ),
            },
            {
              title: '满分',
              dataIndex: 'max',
              width: 72,
              render: (value: number | null) => value ?? '—',
            },
            {
              title: '证据原文',
              dataIndex: 'evidence',
              ellipsis: true,
              render: (value: string) => value || '—',
            },
            {
              title: '批注 / 建议',
              dataIndex: 'note',
              ellipsis: true,
              render: (value: string) => value || '—',
            },
          ]}
        />
      </Space>
    </SectionCard>
  );
}
