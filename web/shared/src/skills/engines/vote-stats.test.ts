import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { parseVoteCsv, renderVoteXlsx, tallyVotes, voteStatsCsv } from './vote-stats';

describe('tallyVotes per-voter', () => {
  it('counts options, blanks and percentages', () => {
    const stats = tallyVotes(
      '学号,选项\nS01,A\nS02,B\nS03,A\nS04,A\nS05,\n',
      6,
    );
    expect(stats.mode).toBe('per-voter');
    expect(stats.participants).toBe(5);
    expect(stats.blank).toBe(1);
    expect(stats.counts.map((item) => [item.option, item.count])).toEqual([
      ['A', 3],
      ['B', 1],
    ]);
    expect(stats.counts[0].percent).toBe(60);
    expect(stats.missing).toBe(1);
    expect(stats.warnings.join('')).toContain('未作答');
    expect(stats.warnings.join('')).toContain('还有 1 人');
  });

  it('handles quoted option text and case-folded letters', () => {
    const stats = tallyVotes('voter,choice\n1,"选项, 甲"\n2,"选项, 甲"\n3,b\n');
    expect(stats.counts).toEqual([
      { option: '选项, 甲', count: 2, percent: 66.7 },
      { option: 'B', count: 1, percent: 33.3 },
    ]);
  });

  it('accepts TSV and skips comments', () => {
    const stats = tallyVotes('# 七年级二班\n学号\t选项\nS1\tA\nS2\tC\n');
    expect(stats.participants).toBe(2);
    expect(stats.counts.map((item) => item.option)).toEqual(['A', 'C']);
  });
});

describe('tallyVotes tally mode', () => {
  it('reads option/count rows without a header', () => {
    const stats = tallyVotes('A,12\nB,5\nC,3\n');
    expect(stats.mode).toBe('tally');
    expect(stats.participants).toBe(20);
    expect(stats.counts[0]).toEqual({ option: 'A', count: 12, percent: 60 });
  });

  it('reads a named tally header and flags non-numeric counts', () => {
    const parsed = parseVoteCsv('选项,人数\nA,8\nB,abc\nC,2\n');
    expect(parsed.mode).toBe('tally');
    expect(parsed.warnings.join('')).toContain('B');
    const stats = tallyVotes('选项,人数\nA,8\nB,abc\nC,2\n');
    expect(stats.participants).toBe(10);
    expect(stats.counts.map((item) => item.count)).toEqual([8, 2]);
  });
});

describe('vote exports', () => {
  it('serialises CSV with a total line', () => {
    const csv = voteStatsCsv(tallyVotes('学号,选项\nS1,A\nS2,B\nS3,A\n'));
    expect(csv.split('\n')[0]).toBe('选项,票数,占比(%)');
    expect(csv).toContain('A,2,66.7');
    expect(csv.trim().endsWith('合计,3,100')).toBe(true);
  });

  it('writes an XLSX with expected and missing counts', async () => {
    const stats = tallyVotes('学号,选项\nS1,A\nS2,B\nS3,A\n', 5);
    const blob = await renderVoteXlsx(stats, '课堂投票');
    const workbook = XLSX.read(new Uint8Array(await blob.arrayBuffer()), { type: 'array' });
    const rows = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets['投票统计'], { header: 1 });
    expect(rows[0]).toEqual(['选项', '票数', '占比(%)']);
    expect(rows[1]).toEqual(['A', 2, 66.7]);
    expect(rows.find((row) => row[0] === '未提交')?.[1]).toBe(2);
  });
});
