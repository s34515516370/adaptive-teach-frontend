import * as XLSX from 'xlsx';

/**
 * Client-side XLSX renderer (ADR-1023). Exam blueprints and score tables come
 * back as markdown tables; SheetJS turns each table into a worksheet locally.
 * The server stores the resulting .xlsx and never builds spreadsheets itself.
 */

const TABLE_ROW = /^\s*\|(.+)\|\s*$/;
const TABLE_SEP = /^\s*\|[\s:|-]+\|\s*$/;

export function extractMarkdownTables(source: string): string[][][] {
  const tables: string[][][] = [];
  let current: string[][] = [];
  const flush = () => {
    if (current.length) tables.push(current);
    current = [];
  };
  for (const raw of source.replace(/\r\n/g, '\n').split('\n')) {
    if (TABLE_ROW.test(raw)) {
      if (TABLE_SEP.test(raw)) continue;
      const cells = raw
        .trim()
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map((cell) => cell.replace(/\*\*|`/g, '').trim());
      current.push(cells);
      continue;
    }
    flush();
  }
  flush();
  return tables;
}

function sheetName(index: number, firstRow: string[] | undefined): string {
  const head = (firstRow ?? []).find((cell) => cell.length > 0) ?? '';
  const clean = head.replace(/[\\/:*?[\]'"]/g, '').trim().slice(0, 20);
  return clean || `表格${index + 1}`;
}

export async function renderMarkdownXlsx(source: string, title: string): Promise<Blob> {
  const tables = extractMarkdownTables(source);
  if (tables.length === 0) throw new Error('内容中没有可导出的表格');
  const workbook = XLSX.utils.book_new();
  workbook.Props = { Title: title, Author: '多态教学辅助工作站' };
  tables.forEach((rows, index) => {
    const sheet = XLSX.utils.aoa_to_sheet(rows);
    const width = rows[0]?.map((_, column) => ({
      wch: Math.min(
        40,
        Math.max(8, ...rows.map((row) => String(row[column] ?? '').length * 2 + 2)),
      ),
    }));
    sheet['!cols'] = width;
    XLSX.utils.book_append_sheet(workbook, sheet, sheetName(index, rows[0]));
  });
  const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  return new Blob([buffer as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

export function xlsxFilename(title: string): string {
  const clean = title.replace(/[\\/:*?"<>|]/g, '').trim() || '表格';
  return `${clean.slice(0, 80)}.xlsx`;
}
