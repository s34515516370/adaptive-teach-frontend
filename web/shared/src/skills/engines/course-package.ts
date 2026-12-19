import { strToU8, zipSync } from 'fflate';

/**
 * Course package bundling (tc-08). The model returns one markdown course plan;
 * the browser splits it into a README, the full plan and one file per H2
 * section (lessons/units), then zips it locally. No server round trip and no
 * model call.
 */

export type CoursePackage = {
  files: Record<string, string>;
  lessons: string[];
  filename: string;
};

type Section = { title: string; body: string };

const H2 = /^##\s+(.+?)\s*$/;

export function splitCourseSections(markdown: string): Section[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const sections: Section[] = [];
  let current: Section | null = null;
  for (const line of lines) {
    const match = line.match(H2);
    if (match) {
      if (current) sections.push(current);
      current = { title: match[1].replace(/\*\*|`/g, '').trim(), body: '' };
      continue;
    }
    if (current) current.body += `${line}\n`;
  }
  if (current) sections.push(current);
  return sections.filter((section) => section.title.length > 0);
}

export function packageSlug(title: string, fallback: string): string {
  const cleaned = title
    // "1. 课程定位" reads well as a heading but not as a file name.
    .replace(/^\d+[.、]\s*/, '')
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
    .slice(0, 40);
  return cleaned || fallback;
}

/**
 * Build the package file map. The full plan is always kept verbatim; section
 * files are a convenience for per-lesson editing, not a re-generation.
 */
export function buildCoursePackage(markdown: string, title: string): CoursePackage {
  const body = markdown.trim();
  if (!body) throw new Error('课程方案为空，无法打包');
  const sections = splitCourseSections(body);
  const lessons: string[] = [];
  const files: Record<string, string> = {};
  const index = sections.map((section, position) => {
    const name = `课时/${String(position + 1).padStart(2, '0')}-${packageSlug(section.title, `单元${position + 1}`)}.md`;
    files[name] = `# ${section.title}\n\n${section.body.trim()}\n`;
    lessons.push(name);
    return `- [${section.title}](${name})`;
  });
  files['课程方案.md'] = `${body}\n`;
  files['README.md'] = [
    `# ${title} · 课程包`,
    '',
    `本包由浏览器本地打包，包含完整课程方案与 ${sections.length} 个课时/单元文件。`,
    '',
    '## 文件',
    '',
    '- 课程方案.md：完整原始方案',
    ...index,
    '',
    '> 打包不改变模型输出；编辑课时文件后请自行合并回主方案。',
    '',
  ].join('\n');
  return {
    files,
    lessons,
    filename: `${packageSlug(title, '课程包')}-课程包.zip`,
  };
}

export async function renderCoursePackageZip(markdown: string, title: string): Promise<{ blob: Blob; filename: string }> {
  const pkg = buildCoursePackage(markdown, title);
  const zipped = zipSync(
    Object.fromEntries(Object.entries(pkg.files).map(([name, content]) => [name, strToU8(content)])),
    { level: 6 },
  );
  // fflate types the buffer as ArrayBufferLike; the zip is a fresh non-shared
  // buffer, so pass it to Blob as an ArrayBuffer.
  const bytes = zipped.slice();
  return { blob: new Blob([bytes.buffer as ArrayBuffer], { type: 'application/zip' }), filename: pkg.filename };
}
