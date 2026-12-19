import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import OcrAnswerOverlay from './OcrAnswerOverlay';

const preview = {
  url: 'blob:test',
  width: 640,
  height: 240,
  confidence: 95,
  text: '得分 3/4',
  boxes: [
    { text: '得分', confidence: 92, x0: 40, y0: 40, x1: 100, y1: 90 },
    { text: '3/4', confidence: 48, x0: 160, y0: 50, x1: 220, y1: 96 },
  ],
};

describe('OcrAnswerOverlay', () => {
  it('renders one positioned box per word with its source coordinates', () => {
    const html = renderToStaticMarkup(<OcrAnswerOverlay preview={preview} />);
    expect(html).toContain('平均置信度');
    expect(html).toContain('2 个识别框');
    expect(html).toContain('alt="已识别的答题照片"');
    expect((html.match(/title=/g) ?? []).length).toBe(2);
    expect(html).toContain('left:6.25%');
    expect(html).toContain('width:9.375%');
    expect(html).toContain('top:16.666666666666664%');
    expect(html).toContain('title="3/4（置信度 48%）"');
  });
});
