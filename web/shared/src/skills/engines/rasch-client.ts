import * as XLSX from 'xlsx';

/**
 * Client-side Rasch estimation (ADR-1023). The teacher's CSV never leaves the
 * browser; a small joint-maximum-likelihood routine produces item difficulty
 * and student ability estimates, then SheetJS writes the report workbook.
 */

export type RaschRow = { student: string; item: string; score: number };

export type RaschResult = {
  students: { id: string; ability: number; total: number; answered: number }[];
  items: { id: string; difficulty: number; p: number; attempts: number }[];
  rows: RaschRow[];
  iterations: number;
  meanAbility: number;
};

const MAX_ITERATIONS = 30;

function logit(p: number): number {
  const clamped = Math.min(Math.max(p, 0.01), 0.99);
  return Math.log(clamped / (1 - clamped));
}

export function parseAnswerCsv(csv: string): RaschRow[] {
  const lines = csv.replace(/\r\n/g, '\n').split('\n').filter((line) => line.trim() !== '');
  if (lines.length < 2) throw new Error('CSV 至少需要表头和一行作答');
  const header = lines[0].split(',').map((cell) => cell.trim().toLowerCase());
  const idx = { student: header.indexOf('student'), item: header.indexOf('item'), score: header.indexOf('score') };
  if (idx.student < 0 || idx.item < 0 || idx.score < 0) throw new Error('CSV 表头必须包含 student,item,score');
  const rows: RaschRow[] = [];
  for (const line of lines.slice(1)) {
    const cells = line.split(',').map((cell) => cell.trim());
    const score = Number(cells[idx.score]);
    if (!cells[idx.student] || !cells[idx.item] || Number.isNaN(score) || (score !== 0 && score !== 1)) {
      throw new Error(`非法数据行：${line}`);
    }
    rows.push({ student: cells[idx.student], item: cells[idx.item], score });
  }
  if (rows.length === 0) throw new Error('CSV 没有有效作答');
  const students = new Set(rows.map((row) => row.student)).size;
  const items = new Set(rows.map((row) => row.item)).size;
  if (students < 2 || items < 2) throw new Error('Rasch 估计至少需要 2 名学生与 2 道题');
  return rows;
}

export function estimateRasch(rows: RaschRow[]): RaschResult {
  const studentIds = [...new Set(rows.map((row) => row.student))];
  const itemIds = [...new Set(rows.map((row) => row.item))];
  const observed = new Map<string, number>();
  for (const row of rows) observed.set(`${row.student}\u0000${row.item}`, row.score);

  const ability = new Map(studentIds.map((id) => [id, 0]));
  const difficulty = new Map(itemIds.map((id) => [id, 0]));
  let iterations = 0;

  for (let step = 0; step < MAX_ITERATIONS; step += 1) {
    iterations = step + 1;
    // Update each ability against current difficulties, then each difficulty
    // against the new abilities. This is the usual JMLE alternation and
    // converges quickly on classroom-sized matrices.
    for (const student of studentIds) {
      let delta = 0;
      for (const item of itemIds) {
        const score = observed.get(`${student}\u0000${item}`);
        if (score === undefined) continue;
        const p = 1 / (1 + Math.exp(-(ability.get(student)! - difficulty.get(item)!)));
        delta += score - p;
      }
      if (delta !== 0) ability.set(student, clampLogit(ability.get(student)! + 0.5 * delta));
    }
    for (const item of itemIds) {
      let delta = 0;
      for (const student of studentIds) {
        const score = observed.get(`${student}\u0000${item}`);
        if (score === undefined) continue;
        const p = 1 / (1 + Math.exp(-(ability.get(student)! - difficulty.get(item)!)));
        delta += p - score;
      }
      if (delta !== 0) difficulty.set(item, clampLogit(difficulty.get(item)! + 0.5 * delta));
    }
    // Centre the scale so abilities and difficulties share one origin.
    const abilMean = avg([...ability.values()]);
    const diffMean = avg([...difficulty.values()]);
    for (const id of studentIds) ability.set(id, clampLogit(ability.get(id)! - abilMean));
    for (const id of itemIds) difficulty.set(id, clampLogit(difficulty.get(id)! - diffMean));
  }

  const students = studentIds.map((id) => {
    const own = rows.filter((row) => row.student === id);
    return { id, ability: round(ability.get(id)!), total: own.reduce((sum, row) => sum + row.score, 0), answered: own.length };
  });
  const items = itemIds.map((id) => {
    const own = rows.filter((row) => row.item === id);
    const attempts = own.length;
    const correct = own.reduce((sum, row) => sum + row.score, 0);
    return { id, difficulty: round(difficulty.get(id)!), p: attempts ? round(correct / attempts) : 0, attempts };
  });
  return {
    students: students.sort((a, b) => b.ability - a.ability),
    items: items.sort((a, b) => b.difficulty - a.difficulty),
    rows,
    iterations,
    meanAbility: round(avg(students.map((student) => student.ability))),
  };
}

function clampLogit(value: number): number {
  return Math.min(Math.max(value, -6), 6);
}

function avg(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / (values.length || 1);
}

function round(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function raschMarkdown(result: RaschResult, className: string): string {
  const hard = result.items.slice(0, 3);
  const easy = result.items.slice(-3).reverse();
  return [
    `# Rasch 学情画像${className ? ` · ${className}` : ''}`,
    '',
    `- 学生：${result.students.length} 人｜题目：${result.items.length} 道｜作答记录：${result.rows.length} 条`,
    `- 迭代：${result.iterations} 次｜平均能力值：${result.meanAbility.toFixed(2)}`,
    '',
    '## 学生能力',
    '',
    '| 学生 | 能力值 | 答对 | 作答数 |',
    '|---|---|---|---|',
    ...result.students.map((student) => `| ${student.id} | ${student.ability.toFixed(2)} | ${student.total} | ${student.answered} |`),
    '',
    '## 题目难度',
    '',
    '| 题目 | 难度值 | 正确率 | 作答数 |',
    '|---|---|---|---|',
    ...result.items.map((item) => `| ${item.id} | ${item.difficulty.toFixed(2)} | ${(item.p * 100).toFixed(0)}% | ${item.attempts} |`),
    '',
    '## 教学建议',
    '',
    `- 最难题目：${hard.map((item) => `${item.id}（${item.difficulty.toFixed(2)}）`).join('、') || '—'}，建议拆分步骤或补充前置知识。`,
    `- 最易题目：${easy.map((item) => `${item.id}（${item.difficulty.toFixed(2)}）`).join('、') || '—'}，可作为课堂热身。`,
    '- 能力值低于 -1 的学生建议小班补差；高于 +1 的学生可提供拓展任务。',
  ].join('\n');
}

export async function renderRaschXlsx(result: RaschResult): Promise<Blob> {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.aoa_to_sheet([
      ['学生', '能力值', '答对', '作答数'],
      ...result.students.map((student) => [student.id, student.ability, student.total, student.answered]),
    ]),
    '学生能力',
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.aoa_to_sheet([
      ['题目', '难度值', '正确率', '作答数'],
      ...result.items.map((item) => [item.id, item.difficulty, item.p, item.attempts]),
    ]),
    '题目难度',
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.aoa_to_sheet([
      ['指标', '数值'],
      ['学生数', result.students.length],
      ['题目数', result.items.length],
      ['作答数', result.rows.length],
      ['迭代次数', result.iterations],
      ['平均能力值', result.meanAbility],
    ]),
    '汇总',
  );
  const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  return new Blob([buffer as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

export function raschFilename(className: string): string {
  const clean = className.replace(/[\\/:*?"<>|]/g, '').trim() || '学情画像';
  return `${clean.slice(0, 80)}-Rasch.xlsx`;
}
