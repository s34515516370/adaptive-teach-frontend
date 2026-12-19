import { useMemo, useState } from 'react';
import { Alert, Button, Input, Progress, Space, Tag, Typography, message } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import { SectionCard } from '@edu-kb/shared';
import { renderVoteXlsx, tallyVotes, voteStatsCsv } from '@edu-kb/shared/skills-votes';
import { downloadBlob, saveTextFile } from '../utils/files';

const SAMPLE = '学号,选项\nS01,A\nS02,B\nS03,A\nS04,C\nS05,A';

/**
 * Vote statistics for tc-16. The teacher pastes the rows collected in class
 * (one per student, or option/count tallies); counts, share and missing
 * submissions are calculated locally and can be exported.
 */
export default function VotePanel({ expected }: { expected?: number }) {
  const [csv, setCsv] = useState(SAMPLE);
  const stats = useMemo(() => tallyVotes(csv, expected ?? null), [csv, expected]);
  const [exporting, setExporting] = useState(false);

  const exportXlsx = async () => {
    setExporting(true);
    try {
      const blob = await renderVoteXlsx(stats, '课堂投票统计');
      downloadBlob(blob, '课堂投票统计.xlsx');
    } catch (err) {
      message.error((err as Error).message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <SectionCard
      title="课堂投票统计"
      extra={
        <Space>
          <Button
            size="small"
            icon={<DownloadOutlined />}
            disabled={stats.counts.length === 0}
            onClick={() => saveTextFile(voteStatsCsv(stats), '课堂投票统计.csv', 'text/csv;charset=utf-8')}
          >
            导出 CSV
          </Button>
          <Button
            size="small"
            type="primary"
            icon={<DownloadOutlined />}
            loading={exporting}
            disabled={stats.counts.length === 0}
            onClick={() => void exportXlsx()}
          >
            导出 XLSX
          </Button>
        </Space>
      }
    >
      <Space direction="vertical" size={12} style={{ width: '100%' }}>
        <Typography.Text type="secondary">
          粘贴投票结果：每行一名学生（学号,选项），或「选项,人数」的汇总格式；数据只在浏览器内统计。
        </Typography.Text>
        <Input.TextArea
          value={csv}
          onChange={(event) => setCsv(event.target.value)}
          autoSize={{ minRows: 5, maxRows: 12 }}
          placeholder="学号,选项&#10;S01,A&#10;S02,B"
        />

        {stats.counts.length === 0 ? (
          <Alert type="info" showIcon message="还没有可统计的投票" description="粘贴至少一行「学号,选项」或「选项,人数」。" />
        ) : (
          <>
            <Space wrap size={8}>
              <Tag color="blue">参与 {stats.participants} 人</Tag>
              <Tag color="geekblue">{stats.counts.length} 个选项</Tag>
              {stats.blank > 0 && <Tag color="orange">未作答 {stats.blank}</Tag>}
              {stats.expected !== null && (
                <Tag color={stats.missing > 0 ? 'red' : 'green'}>
                  应到 {stats.expected} · 未提交 {stats.missing}
                </Tag>
              )}
            </Space>

            <Space direction="vertical" size={8} style={{ width: '100%' }}>
              {stats.counts.map((item) => (
                <div key={item.option}>
                  <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                    <Typography.Text>{item.option}</Typography.Text>
                    <Typography.Text type="secondary">
                      {item.count} 票 · {item.percent}%
                    </Typography.Text>
                  </Space>
                  <Progress
                    percent={item.percent}
                    showInfo={false}
                    strokeColor={item.percent >= 50 ? '#1677ff' : '#91caff'}
                    size="small"
                  />
                </div>
              ))}
              {stats.blank > 0 && (
                <div>
                  <Typography.Text type="secondary">未作答 {stats.blank} 人</Typography.Text>
                  <Progress
                    percent={stats.participants > 0 ? Number(((stats.blank / stats.participants) * 100).toFixed(1)) : 0}
                    showInfo={false}
                    strokeColor="#d9d9d9"
                    size="small"
                  />
                </div>
              )}
            </Space>

            {stats.warnings.length > 0 && (
              <Alert
                type="warning"
                showIcon
                message="统计提示"
                description={
                  <ul style={{ margin: 0, paddingLeft: 18 }}>
                    {stats.warnings.map((warning) => (
                      <li key={warning}>{warning}</li>
                    ))}
                  </ul>
                }
              />
            )}
          </>
        )}
      </Space>
    </SectionCard>
  );
}
