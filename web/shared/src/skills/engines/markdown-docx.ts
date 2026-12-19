import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';

/**
 * Client-side DOCX renderer (ADR-1023). Exam papers, rubrics and lesson plans
 * come back as markdown-lite from the model; the teacher's browser turns them
 * into a real .docx so the server never writes Office files. The parser is
 * deliberately small — headings, bullets, tables and emphasis only — because
 * the model is instructed to emit exactly that subset.
 */

type Block =
  | { kind: 'heading'; level: 1 | 2 | 3 | 4; text: string }
  | { kind: 'bullet'; text: string; level: number }
  | { kind: 'table'; rows: string[][] }
  | { kind: 'code'; text: string }
  | { kind: 'paragraph'; text: string };

const HEADING = /^(#{1,4})\s+(.*)$/;
const BULLET = /^(\s*)[-*+]\s+(.*)$/;
const ORDERED = /^(\s*)\d+[.)]\s+(.*)$/;
const TABLE_ROW = /^\s*\|(.+)\|\s*$/;
const TABLE_SEP = /^\s*\|[\s:|-]+\|\s*$/;

export function parseMarkdownLite(source: string): Block[] {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let table: string[][] = [];
  let fence: { lang: string; lines: string[] } | null = null;

  const flushParagraph = () => {
    const text = paragraph.join('\n').trim();
    if (text) blocks.push({ kind: 'paragraph', text });
    paragraph = [];
  };
  const flushTable = () => {
    if (table.length) blocks.push({ kind: 'table', rows: table });
    table = [];
  };

  for (const line of lines) {
    if (fence) {
      if (line.trim().startsWith('```')) {
        blocks.push({ kind: 'code', text: fence.lines.join('\n') });
        fence = null;
      } else {
        fence.lines.push(line);
      }
      continue;
    }
    const fenceStart = line.match(/^\s*```(\w*)/);
    if (fenceStart) {
      flushParagraph();
      flushTable();
      fence = { lang: fenceStart[1], lines: [] };
      continue;
    }
    if (TABLE_ROW.test(line)) {
      flushParagraph();
      if (TABLE_SEP.test(line)) continue;
      const cells = line
        .trim()
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map((cell) => cell.replace(/\*\*/g, '').trim());
      table.push(cells);
      continue;
    }
    flushTable();
    const heading = line.match(HEADING);
    if (heading) {
      flushParagraph();
      blocks.push({ kind: 'heading', level: heading[1].length as 1 | 2 | 3 | 4, text: heading[2].trim() });
      continue;
    }
    const bullet = line.match(BULLET) ?? line.match(ORDERED);
    if (bullet) {
      flushParagraph();
      const indent = bullet[1].replace(/\t/g, '  ').length;
      blocks.push({ kind: 'bullet', text: bullet[2].trim(), level: indent >= 4 ? 1 : 0 });
      continue;
    }
    if (!line.trim()) {
      flushParagraph();
      continue;
    }
    paragraph.push(line.trim());
  }
  if (fence) blocks.push({ kind: 'code', text: fence.lines.join('\n') });
  flushParagraph();
  flushTable();
  return blocks;
}

/** Split **bold** and `code` runs for Word text. */
function runs(text: string): TextRun[] {
  const out: TextRun[] = [];
  const token = /\*\*([^*]+)\*\*|`([^`]+)`/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = token.exec(text)) !== null) {
    if (match.index > last) out.push(new TextRun(text.slice(last, match.index)));
    if (match[1]) out.push(new TextRun({ text: match[1], bold: true }));
    if (match[2]) out.push(new TextRun({ text: match[2], font: 'Consolas' }));
    last = token.lastIndex;
  }
  if (last < text.length) out.push(new TextRun(text.slice(last)));
  return out.length ? out : [new TextRun(text)];
}

const HEADING_LEVELS = {
  1: HeadingLevel.HEADING_1,
  2: HeadingLevel.HEADING_2,
  3: HeadingLevel.HEADING_3,
  4: HeadingLevel.HEADING_4,
} as const;

function tableBlock(rows: string[][]): Table {
  const width = Math.max(...rows.map((row) => row.length));
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: 'BFBFBF' },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: 'BFBFBF' },
      left: { style: BorderStyle.SINGLE, size: 4, color: 'BFBFBF' },
      right: { style: BorderStyle.SINGLE, size: 4, color: 'BFBFBF' },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 2, color: 'D9D9D9' },
      insideVertical: { style: BorderStyle.SINGLE, size: 2, color: 'D9D9D9' },
    },
    rows: rows.map((row, rowIndex) => {
      const cells: TableCell[] = [];
      for (let i = 0; i < width; i += 1) {
        cells.push(
          new TableCell({
            children: [
              new Paragraph({
                children: [new TextRun({ text: row[i] ?? '', bold: rowIndex === 0 })],
                alignment: AlignmentType.LEFT,
              }),
            ],
          }),
        );
      }
      return new TableRow({ children: cells, tableHeader: rowIndex === 0 });
    }),
  });
}

export function buildDocx(source: string, title: string): Document {
  const blocks = parseMarkdownLite(source);
  const children: (Paragraph | Table)[] = [];
  const headingText = blocks.find((block) => block.kind === 'heading' && block.level === 1);
  if (!headingText || headingText.kind !== 'heading' || headingText.text !== title) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: title, bold: true, size: 36 })],
        alignment: AlignmentType.CENTER,
        spacing: { after: 240 },
      }),
    );
  }
  for (const block of blocks) {
    switch (block.kind) {
      case 'heading':
        children.push(
          new Paragraph({
            children: [new TextRun({ text: block.text, bold: true })],
            heading: HEADING_LEVELS[block.level],
            spacing: { before: 200, after: 100 },
          }),
        );
        break;
      case 'bullet':
        children.push(
          new Paragraph({
            children: runs(block.text),
            bullet: { level: block.level },
            spacing: { after: 60 },
          }),
        );
        break;
      case 'table':
        children.push(tableBlock(block.rows));
        children.push(new Paragraph({ text: '', spacing: { after: 120 } }));
        break;
      case 'code':
        children.push(
          new Paragraph({
            children: block.text.split('\n').flatMap((line, index) => [
              ...(index ? [new TextRun({ break: 1 })] : []),
              new TextRun({ text: line, font: 'Consolas', size: 18 }),
            ]),
            shading: { fill: 'F5F5F5' },
            spacing: { after: 120 },
          }),
        );
        break;
      default:
        children.push(new Paragraph({ children: runs(block.text), spacing: { after: 120 } }));
    }
  }
  return new Document({
    creator: '多态教学辅助工作站',
    title,
    description: '在教师浏览器本地生成；服务端仅保存产物',
    styles: {
      default: {
        document: { run: { font: 'Microsoft YaHei', size: 22 }, paragraph: { spacing: { line: 320 } } },
      },
    },
    sections: [{ children }],
  });
}

export async function renderMarkdownDocx(source: string, title: string): Promise<Blob> {
  return Packer.toBlob(buildDocx(source, title));
}

export function docxFilename(title: string): string {
  const clean = title.replace(/[\\/:*?"<>|]/g, '').trim() || '教学文档';
  return `${clean.slice(0, 80)}.docx`;
}
