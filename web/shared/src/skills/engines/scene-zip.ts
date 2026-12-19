import { strToU8, zipSync } from 'fflate';

/**
 * Package a 3D lesson entirely in the browser (ADR-1023): scene.json keeps the
 * validated SceneSpec, model.glb is the exported geometry and poster.png is an
 * optional preview render. The ZIP is the teacher-facing download; the GLB
 * stays a standalone artifact for other tools.
 */

export interface ScenePackageInput {
  scene: unknown;
  glb: Blob;
  poster?: Blob;
}

export function sceneZipFilename(title: string, extension = 'zip'): string {
  const clean = title.replace(/[\\/:*?"<>|]/g, '').trim() || '3D课件包';
  return `${clean.slice(0, 80)}.${extension}`;
}

function readme(title: string, hasPoster: boolean): string {
  return [
    `# ${title}`,
    '',
    '本课件包由浏览器本地生成，未上传任何第三方渲染/模型服务。',
    '',
    '- `scene.json`：受约束的 SceneSpec（几何、步骤、相机、物理参数）',
    '- `model.glb`：Three.js 导出的 glTF 二进制场景',
    hasPoster ? '- `poster.png`：课件预览图' : '',
    '',
    '在课件编辑器中重新导入 `scene.json` 即可复现讲解步骤。',
    '',
  ].filter((line) => line !== null).join('\n');
}

export async function renderSceneZip(input: ScenePackageInput): Promise<Blob> {
  const sceneJson = JSON.stringify(input.scene, null, 2);
  const entries: Record<string, Uint8Array> = {
    'scene.json': strToU8(sceneJson),
    'model.glb': new Uint8Array(await input.glb.arrayBuffer()),
    'README.md': strToU8(readme((input.scene as { title?: string })?.title ?? '3D课件包', Boolean(input.poster))),
  };
  if (input.poster && input.poster.size > 0) {
    entries['poster.png'] = new Uint8Array(await input.poster.arrayBuffer());
  }
  return new Blob([zipSync(entries, { level: 6 })], { type: 'application/zip' });
}
