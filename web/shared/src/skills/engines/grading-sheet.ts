import * as XLSX from 'xlsx';
import { extractMarkdownTables } from './markdown-xlsx';

/**
 * Deterministic grading-table arithmetic (tc-11/12/13). The model returns
 * per-criterion scores as a markdown table; the teacher then adjusts cells and
 * exports the recalculated sheet locally. Nothing here calls a model.
 */

export type GradingRow = {
  index: number;
  label: string;
  score: number | null;
  max: number | null;
  evidence: string;
  note: string;
  cells: string[];
};

export type GradingSummary = {
  found: boolean;
  sourceTableRows: string[][];
  rows: GradingRow[];
  total: number;
  fullScore: number | null;
  percent: number | null;
  band: string;
  missing: number;
  warnings: string[];
};

const SCORE_HEADER = /(得分|分值|分数|score|points?)/i;
const SCORE_HEADER_EXCLUDE = /(得分点|标准|rubric|满分|理由|说明|建议|comment|suggest|evidence)/i;
const MAX_HEADER = /(满分|上限|max)/i;
const LABEL_HEADER = /(分项|得分点|位置|维度|项目|题目|评价点|item|dimension|criterion|criteria|aspect|point)/i;
const EVIDENCE_HEADER = /(证据|原文|引用|依据|evidence|quote)/i;
const NOTE_HEADER = /(批注|建议|说明|理由|comment|suggest)/i;
// A model table often ends with its own total row; counting it again doubles
// the score, so the total row is skipped and the recomputed total is trusted.
const TOTAL_LABEL = /^(总分|合计|总计|小计|total|sum|overall)$/i;

function normalizeFullWidth(text: string): string {
  return text.replace(/[０-９．／，]/g, (char) => {
    const code = char.charCodeAt(0);
    if (code === 0xff0f) return '/';
    if (code === 0xff0c) return ',';
    if (code === 0xff0e) return '.';
    return String.fromCharCode(code - 0xfee0);
  });
}

/** Parse one markdown cell like `3`, `3/5`, `3.5 分`, `—` or `8（优）`. */
export function parseScoreCell(
  cell: string,
): { score: number | null; max: number | null } {
  const text = normalizeFullWidth(cell)
    .replace(/\*\*|`/g, '')
    .replace(/[,，]/g, '')
    .trim();
  if (!text || /^[-—–/\\]+$/.test(text) || /^(n\/?a|无|未答|缺考|不适用)$/i.test(text)) {
    return { score: null, max: null };
  }
  const ratio = text.match(/(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
  if (ratio) {
    return { score: Number(ratio[1]), max: Number(ratio[2]) };
  }
  const number = text.match(/-?\d+(?:\.\d+)?/);
  if (!number) return { score: null, max: null };
  return { score: Number(number[0]), max: null };
}

/** Parse the teacher's "满分" field: `10`, `10 分`, `10/100`. */
export function parseFullScore(value: string | number | undefined): number | null {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : null;
  if (!value) return null;
  const text = normalizeFullWidth(String(value)).replace(/[,，]/g, '');
  const ratio = text.match(/\d+(?:\.\d+)?\s*\/\s*(\d+(?:\.\d+)?)/);
  if (ratio) {
    const total = Number(ratio[1]);
    return total > 0 ? total : null;
  }
  const number = text.match(/\d+(?:\.\d+)?/);
  if (!number) return null;
  const total = Number(number[0]);
  return total > 0 ? total : null;
}

function scoreColumn(header: string[]): number {
  return header.findIndex(
    (cell) => SCORE_HEADER.test(cell) && !SCORE_HEADER_EXCLUDE.test(cell),
  );
}

function columnIndex(header: string[], pattern: RegExp, fallback = -1): number {
  const index = header.findIndex((cell) => pattern.test(cell));
  return index >= 0 ? index : fallback;
}

/** Convert one markdown table into grading rows; null when it has no score column. */
export function parseGradingTable(table: string[][]): GradingRow[] | null {
  if (table.length < 2) return null;
  const header = table[0];
  const scoreIndex = scoreColumn(header);
  if (scoreIndex < 0) return null;
  const maxIndex = columnIndex(header, MAX_HEADER);
  const labelIndex = columnIndex(header, LABEL_HEADER, scoreIndex === 0 ? 1 : 0);
  const evidenceIndex = columnIndex(header, EVIDENCE_HEADER);
  const noteIndex = columnIndex(header, NOTE_HEADER);
  const rows: GradingRow[] = [];
  for (const cells of table.slice(1)) {
    const label = (labelIndex >= 0 ? cells[labelIndex] ?? '' : '').trim();
    const scoreText = (cells[scoreIndex] ?? '').trim();
    if (TOTAL_LABEL.test(label.replace(/\*\*|`/g, '').trim())) continue;
    const parsed = parseScoreCell(scoreText);
    if (!label && !scoreText) continue;
    const maxFromCell = maxIndex >= 0 ? parseScoreCell(cells[maxIndex] ?? '').score : null;
    rows.push({
      index: rows.length,
      label: label || `第 ${rows.length + 1} 项`,
      score: parsed.score,
      max: parsed.max ?? maxFromCell,
      evidence: evidenceIndex >= 0 ? (cells[evidenceIndex] ?? '').trim() : '',
      note: noteIndex >= 0 ? (cells[noteIndex] ?? '').trim() : '',
      cells,
    });
  }
  return rows.length ? rows : null;
}

/** First table in the model output that carries per-criterion scores. */
export function findGradingTable(source: string): { rows: GradingRow[]; table: string[][] } | null {
  for (const table of extractMarkdownTables(source)) {
    const rows = parseGradingTable(table);
    if (rows) return { rows, table };
  }
  return null;
}

function bandFor(percent: number | null, total: number, fullScore: number | null): string {
  if (percent === null) return fullScore === null && total > 0 ? '未设满分' : '';
  if (percent >= 90) return '优秀';
  if (percent >= 80) return '良好';
  if (percent >= 60) return '及格';
  return '待提高';
}

/**
 * Recalculate a grading table. Scores outside [0, max] are clamped (and
 * reported), missing scores count as 0 and are reported separately so a
 * teacher never mistakes a partially filled table for a complete one.
 */
export function summarizeRows(rows: GradingRow[], fullScore: number | null): GradingSummary {
  const warnings: string[] = [];
  let total = 0;
  let missing = 0;
  const scored: GradingRow[] = rows.map((row) => {
    if (row.score === null) {
      missing += 1;
      warnings.push(`第 ${row.index + 1} 项「${row.label}」缺少得分，按 0 计`);
      return { ...row, score: 0 };
    }
    let score = row.score;
    if (score < 0) {
      warnings.push(`第 ${row.index + 1} 项「${row.label}」得分为负，按 0 计`);
      score = 0;
    }
    if (row.max !== null && row.max > 0 && score > row.max) {
      warnings.push(`第 ${row.index + 1} 项「${row.label}」得分 ${score} 超出上限 ${row.max}，按上限计`);
      score = row.max;
    }
    total += score;
    return { ...row, score };
  });
  total = Number(total.toFixed(2));
  if (fullScore !== null && total > fullScore) {
    warnings.push(`合计 ${total} 超过满分 ${fullScore}，请检查是否有加分项或重复计分`);
  }
  const percent = fullScore !== null && fullScore > 0 ? Number(((total / fullScore) * 100).toFixed(1)) : null;
  return {
    found: true,
    sourceTableRows: [],
    rows: scored,
    total,
    fullScore,
    percent,
    band: bandFor(percent, total, fullScore),
    missing,
    warnings,
  };
}

export function summarizeGrading(
  source: string,
  fullScoreValue: string | number | undefined,
): GradingSummary {
  const found = findGradingTable(source);
  if (!found) {
    return {
      found: false,
      sourceTableRows: [],
      rows: [],
      total: 0,
      fullScore: parseFullScore(fullScoreValue),
      percent: null,
      band: '',
      missing: 0,
      warnings: ['未在输出中找到带「得分」列的评分表；可让模型按表格输出，或手动录入后导出'],
    };
  }
  const summary = summarizeRows(found.rows, parseFullScore(fullScoreValue));
  summary.sourceTableRows = found.table;
  return summary;
}

/** Build the XLSX workbook; exported separately so the panel can be tested. */
export function buildGradingWorkbook(
  summary: GradingSummary,
  title: string,
): XLSX.WorkBook {
  const rows: (string | number)[][] = [['序号', '分项', '得分', '满分', '证据原文', '批注/建议']];
  for (const row of summary.rows) {
    rows.push([
      row.index + 1,
      row.label,
      row.score ?? '',
      row.max ?? '',
      row.evidence,
      row.note,
    ]);
  }
  rows.push([]);
  rows.push(['合计', '', summary.total, summary.fullScore ?? '', summary.band, '']);
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  sheet['!cols'] = [{ wch: 6 }, { wch: 28 }, { wch: 10 }, { wch: 10 }, { wch: 40 }, { wch: 40 }];
  const workbook = XLSX.utils.book_new();
  workbook.Props = { Title: title, Author: '多态教学辅助工作站' };
  XLSX.utils.book_append_sheet(workbook, sheet, '评分表');
  return workbook;
}

export async function renderGradingXlsx(
  summary: GradingSummary,
  title: string,
): Promise<Blob> {
  if (!summary.rows.length) throw new Error('没有可导出的评分表');
  const buffer = XLSX.write(buildGradingWorkbook(summary, title), {
    bookType: 'xlsx',
    type: 'array',
  });
  return new Blob([buffer as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}
