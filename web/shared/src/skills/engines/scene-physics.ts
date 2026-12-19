import * as THREE from 'three';
import { parseSceneSpec } from '../contracts';

/**
 * Opt-in Rapier physics for tc-22 virtual labs (ADR-1023). Only the validated
 * SceneSpec primitives are simulated; no model-authored JavaScript runs and
 * no external asset is fetched. The GLB export stays at authored positions;
 * physics is a preview interaction.
 */

export interface PhysicsSimulation {
  step(dt: number): void;
  dispose(): void;
}

export async function createPhysicsSimulation(source: unknown, group: THREE.Group): Promise<PhysicsSimulation> {
  const spec = parseSceneSpec(source);
  const rapier = await import('@dimforge/rapier3d-compat');
  await rapier.init();

  const world = new rapier.World({ x: 0, y: spec.physics?.gravity ?? -9.8, z: 0 });
  const ground = world.createRigidBody(rapier.RigidBodyDesc.fixed().setTranslation(0, -0.6, 0));
  world.createCollider(rapier.ColliderDesc.cuboid(10, 0.1, 10), ground);

  const bodies: { mesh: THREE.Object3D; body: import('@dimforge/rapier3d-compat').RigidBody }[] = [];
  for (const node of spec.nodes) {
    const mesh = group.getObjectByName(node.id);
    if (!mesh) continue;
    const scale = mesh.scale;
    const body = world.createRigidBody(
      rapier.RigidBodyDesc.dynamic()
        .setTranslation(mesh.position.x, mesh.position.y, mesh.position.z)
        .setRotation({ x: mesh.quaternion.x, y: mesh.quaternion.y, z: mesh.quaternion.z, w: mesh.quaternion.w }),
    );
    let collider: import('@dimforge/rapier3d-compat').ColliderDesc;
    switch (node.geometry) {
      case 'sphere':
        collider = rapier.ColliderDesc.ball(0.5 * Math.max(scale.x, scale.y, scale.z));
        break;
      case 'cylinder':
      case 'cone':
        collider = rapier.ColliderDesc.cylinder(0.5 * scale.y, 0.5 * Math.max(scale.x, scale.z));
        break;
      case 'torus':
        collider = rapier.ColliderDesc.ball(0.4 * Math.max(scale.x, scale.y, scale.z));
        break;
      default:
        collider = rapier.ColliderDesc.cuboid(0.5 * scale.x, 0.5 * scale.y, 0.5 * scale.z);
    }
    world.createCollider(collider, body);
    bodies.push({ mesh, body });
  }

  return {
    step(dt: number) {
      world.timestep = Math.min(Math.max(dt, 1 / 240), 1 / 30);
      world.step();
      for (const { mesh, body } of bodies) {
        const position = body.translation();
        const rotation = body.rotation();
        mesh.position.set(position.x, position.y, position.z);
        mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
      }
    },
    dispose() {
      world.free();
    },
  };
}
