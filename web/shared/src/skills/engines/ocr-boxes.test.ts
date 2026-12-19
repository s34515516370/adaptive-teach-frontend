import { describe, expect, it } from 'vitest';
import {
  boxPercent,
  collectOcrWords,
  normalizeOcrBoxes,
  normalizeOcrText,
} from './ocr-tesseract';

describe('normalizeOcrBoxes', () => {
  it('keeps confident words and clamps boxes into the image', () => {
    const boxes = normalizeOcrBoxes(
      [
        { text: '得分', confidence: 92, bbox: { x0: 10, y0: 20, x1: 60, y1: 50 } },
        { text: '3', confidence: 88, bbox: { x0: -5, y0: 10, x1: 500, y1: 90 } },
      ],
      320,
      200,
    );
    expect(boxes).toHaveLength(2);
    expect(boxes[1]).toMatchObject({ text: '3', x0: 0, x1: 320, y0: 10, y1: 90 });
  });

  it('drops empty, low-confidence and degenerate boxes', () => {
    const boxes = normalizeOcrBoxes(
      [
        { text: '   ', confidence: 99, bbox: { x0: 1, y0: 1, x1: 10, y1: 10 } },
        { text: '糊', confidence: 12, bbox: { x0: 1, y0: 1, x1: 10, y1: 10 } },
        { text: '反', confidence: 90, bbox: { x0: 30, y0: 30, x1: 20, y1: 20 } },
        { text: '缺', confidence: 90, bbox: { x0: 1, y0: 1 } },
      ],
      100,
      100,
    );
    expect(boxes).toEqual([]);
  });

  it('returns no boxes when the image size is unknown', () => {
    expect(normalizeOcrBoxes([{ text: 'a', confidence: 99, bbox: { x0: 0, y0: 0, x1: 1, y1: 1 } }], 0, 0)).toEqual([]);
  });
});

describe('collectOcrWords', () => {
  it('walks blocks, paragraphs, lines and direct words', () => {
    const words = collectOcrWords([
      {
        paragraphs: [
          { lines: [{ words: [{ text: '第一' }, { text: '行' }] }, { words: [{ text: '第二' }] }] },
        ],
      },
      { words: [{ text: '尾' }] },
    ]);
    expect(words.map((word) => word.text)).toEqual(['第一', '行', '第二', '尾']);
  });
});

describe('boxPercent', () => {
  it('scales pixel boxes to percentages of the source image', () => {
    expect(boxPercent({ text: 'x', confidence: 90, x0: 32, y0: 10, x1: 64, y1: 30 }, 320, 100)).toEqual({
      left: '10%',
      top: '10%',
      width: '10%',
      height: '20%',
    });
  });

  it('is zero-safe for an unmeasured image', () => {
    expect(boxPercent({ text: 'x', confidence: 90, x0: 1, y0: 1, x1: 2, y1: 2 }, 0, 0)).toEqual({
      left: '0%',
      top: '0%',
      width: '0%',
      height: '0%',
    });
  });
});

describe('normalizeOcrText', () => {
  it('trims trailing spaces and collapses repeated blank lines', () => {
    expect(normalizeOcrText('  第一行  \r\n\r\n\r\n第二  行 \n')).toBe('第一行\n\n第二行');
  });

  it('drops tesseract spaces between CJK glyphs but keeps CJK/ASCII spacing', () => {
    expect(normalizeOcrText('得 分 3/4\n学 生 答 案')).toBe('得分 3/4\n学生答案');
  });
});
