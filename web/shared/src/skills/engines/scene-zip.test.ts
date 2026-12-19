import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { renderSceneZip, sceneZipFilename } from './scene-zip';

const SCENE = {
  version: '1.0',
  title: '湿地观察 3D',
  nodes: [{ id: 'node_1', label: '水位尺', geometry: 'box', position: [0, 1, 0] }],
  steps: [{ title: '观察', instruction: '看水位', focus: ['node_1'], interaction: 'click' }],
};

function glbBlob(): Blob {
  // "glTF" magic followed by a minimal binary payload.
  return new Blob([new Uint8Array([0x67, 0x6c, 0x54, 0x46, 0x02, 0x00, 0x00, 0x00])], {
    type: 'model/gltf-binary',
  });
}

describe('renderSceneZip', () => {
  it('packages scene.json, model.glb, README and poster', async () => {
    const zip = await renderSceneZip({
      scene: SCENE,
      glb: glbBlob(),
      poster: new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], { type: 'image/png' }),
    });
    expect(zip.type).toBe('application/zip');
    const entries = unzipSync(new Uint8Array(await zip.arrayBuffer()));
    expect(Object.keys(entries).sort()).toEqual(['README.md', 'model.glb', 'poster.png', 'scene.json']);
    expect(JSON.parse(strFromU8(entries['scene.json'])).title).toBe('湿地观察 3D');
    expect([...entries['model.glb'].slice(0, 4)]).toEqual([0x67, 0x6c, 0x54, 0x46]);
    expect(strFromU8(entries['README.md'])).toContain('model.glb');
  });

  it('omits the poster when none was rendered', async () => {
    const entries = unzipSync(new Uint8Array(await (await renderSceneZip({ scene: SCENE, glb: glbBlob() })).arrayBuffer()));
    expect(Object.keys(entries).sort()).toEqual(['README.md', 'model.glb', 'scene.json']);
  });
});

describe('sceneZipFilename', () => {
  it('strips path separators and falls back to a default name', () => {
    expect(sceneZipFilename('a/b:c')).toBe('abc.zip');
    expect(sceneZipFilename('   ')).toBe('3D课件包.zip');
  });
});
