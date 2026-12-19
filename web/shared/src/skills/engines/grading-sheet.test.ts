import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import {
  findGradingTable,
  parseFullScore,
  parseScoreCell,
  renderGradingXlsx,
  summarizeGrading,
} from './grading-sheet';

const OUTPUT = `批改结果如下：

| 得分点 | 得分 | 满分 | 证据原文 | 批注 |
| --- | --- | --- | --- | --- |
| 公式正确 | 3/4 | 4 | 由勾股定理得… | 漏写单位 |
| 计算过程 | 5 | 5 | x = 3 | 步骤清晰 |
| 结论 | — | 1 | 未写 | 需补结论 |

建议补充单位与最终结论。`;

describe('parseScoreCell', () => {
  it('reads numbers, ratios, full-width digits and blanks', () => {
    expect(parseScoreCell('3/4')).toEqual({ score: 3, max: 4 });
    expect(parseScoreCell('３．５ 分')).toEqual({ score: 3.5, max: null });
    expect(parseScoreCell('8（优）')).toEqual({ score: 8, max: null });
    expect(parseScoreCell('—')).toEqual({ score: null, max: null });
    expect(parseScoreCell('未答')).toEqual({ score: null, max: null });
  });
});

describe('summarizeGrading', () => {
  it('finds the score table and totals it against the full score', () => {
    const summary = summarizeGrading(OUTPUT, '10');
    expect(summary.found).toBe(true);
    expect(summary.rows.map((row) => row.score)).toEqual([3, 5, 0]);
    expect(summary.total).toBe(8);
    expect(summary.percent).toBe(80);
    expect(summary.band).toBe('良好');
    expect(summary.missing).toBe(1);
    expect(summary.warnings.join('')).toContain('缺少得分');
    expect(summary.rows[0].max).toBe(4);
  });

  it('clamps a score above the row maximum and reports it', () => {
    const summary = summarizeGrading(
      '| 分项 | 得分 | 满分 |\n| --- | --- | --- |\n| A | 9 | 5 |\n| B | -2 | 5 |',
      '10 分',
    );
    expect(summary.total).toBe(5);
    expect(summary.warnings.join('')).toContain('超出上限');
    expect(summary.warnings.join('')).toContain('得分为负');
  });

  it('warns when the total exceeds the full score', () => {
    const summary = summarizeGrading('| 分项 | 得分 |\n| --- | --- |\n| A | 7 |\n| B | 6 |', 10);
    expect(summary.total).toBe(13);
    expect(summary.percent).toBe(130);
    expect(summary.warnings.join('')).toContain('超过满分');
  });

  it('does not mistake a rubric column for the score column', () => {
    expect(findGradingTable('| 评分标准 | 说明 |\n| --- | --- |\n| 3 分 | 过程完整 |')).toBeNull();
    const missing = summarizeGrading('| 评分标准 | 说明 |\n| --- | --- |\n| 3 分 | 过程完整 |', 10);
    expect(missing.found).toBe(false);
    expect(missing.rows).toEqual([]);
  });

  it('skips the model\'s own total row so the score is not counted twice', () => {
    const summary = summarizeGrading(
      '| 分项 | 得分 |\n| --- | --- |\n| 过程 | 6 |\n| 结论 | 0 |\n| 总分 | 6 |',
      10,
    );
    expect(summary.rows).toHaveLength(2);
    expect(summary.total).toBe(6);
    expect(summary.percent).toBe(60);
  });

  it('reads total scores written as A/B', () => {
    expect(parseFullScore('10/100')).toBe(100);
    expect(parseFullScore('满分 20 分')).toBe(20);
    expect(parseFullScore('')).toBeNull();
  });
});

describe('renderGradingXlsx', () => {
  it('writes a workbook with a recomputed total row', async () => {
    const summary = summarizeGrading(OUTPUT, 10);
    const blob = await renderGradingXlsx(summary, '主观题评分');
    const buffer = new Uint8Array(await blob.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: 'array' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1 });
    expect(rows[0]).toEqual(['序号', '分项', '得分', '满分', '证据原文', '批注/建议']);
    expect(rows[1]).toEqual([1, '公式正确', 3, 4, '由勾股定理得…', '漏写单位']);
    const totalRow = rows.find((row) => row[0] === '合计');
    expect(totalRow?.[2]).toBe(8);
    expect(totalRow?.[4]).toBe('良好');
  });
});
