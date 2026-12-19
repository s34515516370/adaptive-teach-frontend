import { unzipSync, strFromU8 } from 'fflate';
import { describe, expect, it } from 'vitest';
import { buildCoursePackage, packageSlug, renderCoursePackageZip, splitCourseSections } from './course-package';

const PLAN = `# 分数单元课程方案

## 课程定位

最终任务：设计一份分数使用说明。

## 第 1 课时：认识分数

- 目标：理解单位 1
- 活动：折纸

## 第 2 课时：分数加法

- 目标：通分
`;

describe('course package', () => {
  it('splits H2 sections and keeps the full plan', () => {
    const sections = splitCourseSections(PLAN);
    expect(sections.map((section) => section.title)).toEqual(['课程定位', '第 1 课时：认识分数', '第 2 课时：分数加法']);
    const pkg = buildCoursePackage(PLAN, '分数单元');
    expect(pkg.lessons).toHaveLength(3);
    expect(pkg.files['课程方案.md']).toContain('# 分数单元课程方案');
    expect(pkg.files['课时/02-第-1-课时：认识分数.md']).toContain('折纸');
    expect(pkg.filename).toBe('分数单元-课程包.zip');
  });

  it('sanitizes slugs and rejects empty plans', () => {
    expect(packageSlug('第 1 课/分数*加法', '单元')).toBe('第-1-课分数加法');
    expect(packageSlug('1. 课程定位', '单元')).toBe('课程定位');
    expect(() => buildCoursePackage('  ', '空')).toThrow('课程方案为空');
  });

  it('zips real files readable by fflate', async () => {
    const { blob, filename } = await renderCoursePackageZip(PLAN, '分数单元');
    expect(filename.endsWith('.zip')).toBe(true);
    const files = unzipSync(new Uint8Array(await blob.arrayBuffer()));
    expect(Object.keys(files).sort()).toEqual([
      'README.md',
      '课时/01-课程定位.md',
      '课时/02-第-1-课时：认识分数.md',
      '课时/03-第-2-课时：分数加法.md',
      '课程方案.md',
    ].sort());
    expect(strFromU8(files['README.md'])).toContain('分数单元');
  });
});
