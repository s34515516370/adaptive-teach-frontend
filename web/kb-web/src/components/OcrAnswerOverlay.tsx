import { useState } from 'react';
import { Card, Space, Switch, Tag, Typography } from 'antd';
import { boxPercent } from '@edu-kb/shared/skills-ocr';
import type { OcrBox } from '@edu-kb/shared/skills-ocr';

export type OcrPreview = {
  url: string;
  width: number;
  height: number;
  confidence: number;
  boxes: OcrBox[];
  text: string;
};

function boxColor(confidence: number): string {
  if (confidence >= 80) return '#52c41a';
  if (confidence >= 55) return '#faad14';
  return '#ff4d4f';
}

/**
 * Word-level overlay for the photographed answer (tc-11). Boxes are stored in
 * source-image pixels and positioned in percentages, so the overlay tracks the
 * image when the drawer resizes it.
 */
export default function OcrAnswerOverlay({ preview }: { preview: OcrPreview }) {
  const [showBoxes, setShowBoxes] = useState(true);
  const average = preview.boxes.length
    ? Math.round(preview.boxes.reduce((sum, box) => sum + box.confidence, 0) / preview.boxes.length)
    : Math.round(preview.confidence);

  return (
    <Card size="small" className="ocr-answer-preview" styles={{ body: { padding: 12 } }}>
      <Space direction="vertical" size={8} style={{ width: '100%' }}>
        <Space wrap size={8}>
          <Typography.Text strong>答题照片定位</Typography.Text>
          <Tag color={average >= 80 ? 'green' : average >= 55 ? 'orange' : 'red'}>
            平均置信度 {average}%
          </Tag>
          <Typography.Text type="secondary">{preview.boxes.length} 个识别框</Typography.Text>
          <Space size={4}>
            <Switch size="small" checked={showBoxes} onChange={setShowBoxes} />
            <Typography.Text type="secondary">显示坐标框</Typography.Text>
          </Space>
        </Space>
        {preview.width > 0 && preview.height > 0 ? (
          <div
            style={{
              position: 'relative',
              display: 'inline-block',
              maxWidth: '100%',
              lineHeight: 0,
              border: '1px solid var(--kb-border, #d9d9d9)',
              borderRadius: 6,
              overflow: 'hidden',
            }}
          >
            <img
              src={preview.url}
              alt="已识别的答题照片"
              style={{ display: 'block', maxWidth: '100%', maxHeight: 360, height: 'auto' }}
            />
            {showBoxes &&
              preview.boxes.map((box, index) => (
                <span
                  key={`${box.text}-${index}`}
                  title={`${box.text}（置信度 ${box.confidence}%）`}
                  style={{
                    position: 'absolute',
                    ...boxPercent(box, preview.width, preview.height),
                    border: `1px solid ${boxColor(box.confidence)}`,
                    background: `${boxColor(box.confidence)}1f`,
                    borderRadius: 2,
                    boxSizing: 'border-box',
                  }}
                />
              ))}
          </div>
        ) : (
          <Typography.Text type="secondary">未能读取图片尺寸，仅保留识别文字。</Typography.Text>
        )}
        <Typography.Text type="secondary">
          绿框置信度 ≥80%，黄框 ≥55%，红框低于 55%；建议重点复核红框内的批改。
        </Typography.Text>
      </Space>
    </Card>
  );
}
