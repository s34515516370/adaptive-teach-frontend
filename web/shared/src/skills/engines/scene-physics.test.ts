import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createPhysicsSimulation } from './scene-physics';

function specWithBox() {
  return {
    version: '1.0',
    title: '自由落体实验',
    camera: { position: [0, 1.6, 4], target: [0, 0, 0], fov: 50 },
    background: '#0f1115',
    nodes: [
      {
        id: 'node_1',
        label: '小球',
        geometry: 'sphere',
        position: [0, 5, 0],
        scale: [1, 1, 1],
        color: '#60a5fa',
      },
    ],
    steps: [{ title: '释放', instruction: '观察下落', focus: ['node_1'], interaction: 'click' }],
    physics: { enabled: true, gravity: -9.8 },
    runtime: 'three',
  };
}

describe('createPhysicsSimulation', () => {
  it('steps Rapier and writes body transforms back to meshes', async () => {
    const scene = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 8), new THREE.MeshStandardMaterial());
    mesh.name = 'node_1';
    mesh.position.set(0, 5, 0);
    scene.add(mesh);

    const sim = await createPhysicsSimulation(specWithBox(), scene);
    for (let i = 0; i < 120; i += 1) sim.step(1 / 60);
    sim.dispose();

    expect(mesh.position.y).toBeLessThan(1);
    expect(mesh.position.y).toBeGreaterThan(-2);
  });

  it('rejects a scene that does not match the contract', async () => {
    await expect(createPhysicsSimulation({ title: 'bad' }, new THREE.Group())).rejects.toThrow();
  });
});
