import * as XLSX from 'xlsx';

/**
 * Classroom vote tally (tc-16). Teachers paste the rows they collected (one row
 * per student, or one row per option with a count) and the browser computes
 * counts, percentages and missing responses. No model and no upload involved.
 */

export type VoteMode = 'per-voter' | 'tally';

export type VoteCount = {
  option: string;
  count: number;
  percent: number;
};

export type VoteStats = {
  mode: VoteMode;
  counts: VoteCount[];
  participants: number;
  valid: number;
  blank: number;
  expected: number | null;
  missing: number;
  warnings: string[];
};

export type VoteRow = { voter: string; option: string; count: number | null };

const TALLY_HEADER = /(人数|票数|数量|计数|count|tally|votes?)/i;
const OPTION_HEADER = /(选项|答案|选择|option|choice|answer)/i;
const VOTER_HEADER = /(学号|学生|姓名|编号|id|student|voter)/i;
const BLANK_OPTION = /^(未作答|未提交|弃权|空白|空|blank|n\/?a|-)$/i;

function splitCsvLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let cell = '';
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (quoted) {
      if (char === '"' && line[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
    } else if (char === delimiter) {
      cells.push(cell);
      cell = '';
    } else {
      cell += char;
    }
  }
  cells.push(cell);
  return cells;
}

function normalizeOption(raw: string): string {
  const text = raw
    .replace(/^﻿/, '')
    .replace(/^[\s"']+|[\s"']+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (/^[a-zA-Z]$/.test(text)) return text.toUpperCase();
  return text;
}

function numericCell(raw: string): number | null {
  const text = raw.replace(/[,，\s]/g, '');
  if (!/^\d+(?:\.\d+)?$/.test(text)) return null;
  return Number(text);
}

/**
 * Parse CSV/TSV vote input. Header names decide the mode when present; without
 * a header a fully numeric second column is read as a tally, otherwise each
 * row counts as one voter.
 */
export function parseVoteCsv(csv: string): { mode: VoteMode; rows: VoteRow[]; warnings: string[] } {
  const warnings: string[] = [];
  const rawLines = csv
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));
  if (!rawLines.length) return { mode: 'per-voter', rows: [], warnings };
  const delimiter = rawLines[0].includes('\t') ? '\t' : ',';
  const parsed = rawLines.map((line) => splitCsvLine(line, delimiter).map(normalizeOption));
  const first = parsed[0];
  let mode: VoteMode = 'per-voter';
  let start = 0;
  const headerLooksTally =
    (TALLY_HEADER.test(first[1] ?? '') || TALLY_HEADER.test(first[0] ?? '')) &&
    !VOTER_HEADER.test(first[0] ?? '');
  const headerLooksNamed =
    OPTION_HEADER.test(first[0] ?? '') || OPTION_HEADER.test(first[1] ?? '') || VOTER_HEADER.test(first[0] ?? '');
  if (headerLooksTally) {
    mode = 'tally';
    start = 1;
  } else if (headerLooksNamed) {
    // A "学号,选项" header is still per-voter; just skip the header row.
    start = 1;
  } else if (first.length >= 2) {
    const numeric = parsed.every((cells) => numericCell(cells[1] ?? '') !== null);
    if (numeric && parsed.length > 0) {
      mode = 'tally';
    }
  }
  const rows: VoteRow[] = [];
  for (const cells of parsed.slice(start)) {
    const voter = (cells[0] ?? '').trim();
    if (mode === 'tally') {
      // Tally rows are "option,count"; voter rows are "student,option".
      const option = normalizeOption(cells[0] ?? '');
      const count = numericCell(cells[1] ?? '');
      if (!option) continue;
      if (count === null) {
        warnings.push(`「${option}」的票数不是数字，已跳过`);
        continue;
      }
      rows.push({ voter: '', option, count });
      continue;
    }
    const option = normalizeOption(cells[1] ?? '');
    if (!option && !voter) continue;
    rows.push({ voter, option, count: null });
  }
  return { mode, rows, warnings };
}

export function aggregateVoteRows(
  parsed: { mode: VoteMode; rows: VoteRow[]; warnings: string[] },
  expected?: number | null,
): VoteStats {
  const counts = new Map<string, number>();
  let blank = 0;
  let participants = 0;
  for (const row of parsed.rows) {
    if (parsed.mode === 'tally') {
      const count = row.count ?? 0;
      if (count <= 0) continue;
      counts.set(row.option, (counts.get(row.option) ?? 0) + count);
      participants += count;
      continue;
    }
    participants += 1;
    if (!row.option || BLANK_OPTION.test(row.option)) {
      blank += 1;
      continue;
    }
    counts.set(row.option, (counts.get(row.option) ?? 0) + 1);
  }
  const valid = [...counts.values()].reduce((sum, count) => sum + count, 0);
  const denominator = participants || valid;
  const sorted = [...counts.entries()]
    .map(([option, count]) => ({
      option,
      count,
      percent: denominator > 0 ? Number(((count / denominator) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.count - a.count || a.option.localeCompare(b.option, 'zh-Hans-CN'));
  const expectedValue = expected !== undefined && expected !== null && expected > 0 ? expected : null;
  const missing = expectedValue !== null ? Math.max(0, expectedValue - participants) : 0;
  const warnings = [...parsed.warnings];
  if (expectedValue !== null && missing > 0) {
    warnings.push(`按 ${expectedValue} 人计算，还有 ${missing} 人未提交投票`);
  }
  if (parsed.mode === 'per-voter' && parsed.rows.length > 0 && blank > 0) {
    warnings.push(`${blank} 人未作答，已计入参与人数分母`);
  }
  return {
    mode: parsed.mode,
    counts: sorted,
    participants,
    valid,
    blank,
    expected: expectedValue,
    missing,
    warnings,
  };
}

export function tallyVotes(csv: string, expected?: number | null): VoteStats {
  return aggregateVoteRows(parseVoteCsv(csv), expected);
}

export function voteStatsCsv(stats: VoteStats): string {
  const lines = ['选项,票数,占比(%)'];
  for (const item of stats.counts) {
    const option = item.option.includes(',') || item.option.includes('"')
      ? `"${item.option.replace(/"/g, '""')}"`
      : item.option;
    lines.push(`${option},${item.count},${item.percent}`);
  }
  if (stats.blank > 0) lines.push(`未作答,${stats.blank},${stats.participants > 0 ? Number(((stats.blank / stats.participants) * 100).toFixed(1)) : 0}`);
  lines.push(`合计,${stats.participants},100`);
  return `${lines.join('\n')}\n`;
}

export async function renderVoteXlsx(stats: VoteStats, title: string): Promise<Blob> {
  const rows: (string | number)[][] = [
    ['选项', '票数', '占比(%)'],
    ...stats.counts.map((item) => [item.option, item.count, item.percent]),
    ['未作答', stats.blank, stats.participants > 0 ? Number(((stats.blank / stats.participants) * 100).toFixed(1)) : 0],
    [],
    ['参与人数', stats.participants, ''],
    ['应到人数', stats.expected ?? '', ''],
    ['未提交', stats.missing, ''],
  ];
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  sheet['!cols'] = [{ wch: 28 }, { wch: 10 }, { wch: 10 }];
  const workbook = XLSX.utils.book_new();
  workbook.Props = { Title: title, Author: '多态教学辅助工作站' };
  XLSX.utils.book_append_sheet(workbook, sheet, '投票统计');
  const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  return new Blob([buffer as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}
