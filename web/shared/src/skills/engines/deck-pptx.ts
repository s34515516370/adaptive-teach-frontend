import PptxGenJS from 'pptxgenjs';
import { parseDeckSpec, type DeckSpec, type DeckSlide } from '../contracts';

/**
 * Client-side PPTX renderer (ADR-1023). tc-06's outline arrives as a DeckSpec;
 * pptxgenjs turns it into an editable .pptx in the teacher's browser, so the
 * server never writes Office binaries. Invalid specs are rejected before a
 * single slide is created.
 */

type Theme = {
  background: string;
  accent: string;
  title: string;
  body: string;
  muted: string;
  titleBackground: string;
  sectionBackground: string;
};

const THEMES: Record<DeckSpec['theme'], Theme> = {
  default: {
    background: 'FFFFFF',
    accent: '2563EB',
    title: '1F2937',
    body: '374151',
    muted: '6B7280',
    titleBackground: '1E3A8A',
    sectionBackground: '1D4ED8',
  },
  academic: {
    background: 'FBFBF7',
    accent: '7C2D12',
    title: '292524',
    body: '44403C',
    muted: '78716C',
    titleBackground: '7C2D12',
    sectionBackground: '92400E',
  },
  warm: {
    background: 'FFFBF5',
    accent: 'C2410C',
    title: '431407',
    body: '7C2D12',
    muted: '9A3412',
    titleBackground: 'C2410C',
    sectionBackground: 'EA580C',
  },
  contrast: {
    background: '0F172A',
    accent: '38BDF8',
    title: 'F8FAFC',
    body: 'E2E8F0',
    muted: '94A3B8',
    titleBackground: '020617',
    sectionBackground: '1E293B',
  },
};



function addTitleSlide(pptx: PptxGenJS, spec: DeckSpec, slide: DeckSlide, theme: Theme) {
  const s = pptx.addSlide();
  s.background = { color: theme.titleBackground };
  s.addText(slide.title, {
    x: 0.7, y: 1.5, w: 8.6, h: 1.4, fontSize: 34, bold: true, color: 'FFFFFF', align: 'center',
  });
  const subtitle = slide.bullets.join(' · ') || spec.subtitle || '';
  if (subtitle) {
    s.addText(subtitle, { x: 0.7, y: 3.1, w: 8.6, h: 0.6, fontSize: 16, color: 'DBEAFE', align: 'center' });
  }
  s.addText('多态教学辅助工作站 · 在本机浏览器生成', {
    x: 0.7, y: 4.9, w: 8.6, h: 0.4, fontSize: 10, color: 'BFDBFE', align: 'center',
  });
  if (slide.notes) s.addNotes(slide.notes);
}

function addContentSlide(pptx: PptxGenJS, slide: DeckSlide, theme: Theme) {
  const s = pptx.addSlide();
  s.background = { color: theme.background };
  s.addText(slide.title, {
    x: 0.6, y: 0.4, w: 8.8, h: 0.7, fontSize: 24, bold: true, color: theme.title,
  });
  s.addShape('rect', { x: 0.6, y: 1.15, w: 1.4, h: 0.06, fill: { color: theme.accent } });
  if (slide.bullets.length) {
    s.addText(
      slide.bullets.map((bullet) => ({ text: bullet, options: { bullet: { code: '25CF' } } })),
      { x: 0.8, y: 1.45, w: 8.4, h: 3.4, fontSize: 18, color: theme.body, lineSpacing: 28, breakLine: false },
    );
  }
  if (slide.table) {
    s.addTable(
      [slide.table.headers, ...slide.table.rows].map((row, index) =>
        row.map((cell) => ({
          text: cell,
          options: {
            bold: index === 0,
            color: index === 0 ? 'FFFFFF' : theme.body,
            fill: { color: index === 0 ? theme.accent : theme.background },
            fontSize: 12,
          },
        })),
      ),
      { x: 0.8, y: 1.5, w: 8.4, border: { type: 'solid', color: 'D1D5DB', pt: 1 }, autoPage: false },
    );
  }
  if (slide.chart && slide.chart.values.length) {
    s.addChart(
      slide.chart.type,
      [{ name: slide.title, labels: slide.chart.labels, values: slide.chart.values }],
      { x: 0.9, y: 1.5, w: 8.2, h: 3.4, showLegend: slide.chart.labels.length > 1 },
    );
  }
  if (slide.notes) s.addNotes(slide.notes);
  s.addText(`${slide.title}`, { x: 0.6, y: 5.2, w: 8.8, h: 0.3, fontSize: 9, color: theme.muted });
}

function addSectionSlide(pptx: PptxGenJS, slide: DeckSlide, theme: Theme) {
  const s = pptx.addSlide();
  s.background = { color: theme.sectionBackground };
  s.addText(slide.title, {
    x: 0.7, y: 2.0, w: 8.6, h: 1.0, fontSize: 30, bold: true, color: 'FFFFFF', align: 'center',
  });
  if (slide.bullets.length) {
    s.addText(slide.bullets.join('\n'), {
      x: 0.7, y: 3.1, w: 8.6, h: 1.4, fontSize: 14, color: 'E0E7FF', align: 'center',
    });
  }
  if (slide.notes) s.addNotes(slide.notes);
}

export function buildDeck(source: unknown): PptxGenJS {
  const spec = parseDeckSpec(source);
  const theme = THEMES[spec.theme];
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = '多态教学辅助工作站';
  pptx.title = spec.title;
  pptx.subject = spec.subtitle ?? '';
  for (const slide of spec.slides) {
    if (slide.layout === 'title') addTitleSlide(pptx, spec, slide, theme);
    else if (slide.layout === 'section') addSectionSlide(pptx, slide, theme);
    else addContentSlide(pptx, slide, theme);
  }
  return pptx;
}

export async function renderDeckPptx(source: unknown): Promise<Blob> {
  const pptx = buildDeck(source);
  return (await pptx.write({ outputType: pptx.OutputType.blob })) as Blob;
}

export function pptxFilename(title: string): string {
  const clean = title.replace(/[\\/:*?"<>|]/g, '').trim() || '课件';
  return `${clean.slice(0, 80)}.pptx`;
}
