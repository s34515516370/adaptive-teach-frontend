import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { parseSceneSpec, type SceneSpec } from '../contracts';
import { createPhysicsSimulation, type PhysicsSimulation } from './scene-physics';

/**
 * Client-side 3D renderer (ADR-1023). tc-21/tc-22 return a constrained
 * SceneSpec; this module draws it with three.js in the browser and exports a
 * GLB. No server-side rendering, and only whitelisted primitive geometry is
 * ever instantiated.
 */

const PALETTE = ['#60a5fa', '#f472b6', '#fbbf24', '#34d399', '#a78bfa', '#fb923c'];

function geometryFor(kind: string): THREE.BufferGeometry {
  switch (kind) {
    case 'sphere':
      return new THREE.SphereGeometry(0.5, 32, 18);
    case 'cylinder':
      return new THREE.CylinderGeometry(0.5, 0.5, 1, 32);
    case 'cone':
      return new THREE.ConeGeometry(0.5, 1, 32);
    case 'torus':
      return new THREE.TorusGeometry(0.4, 0.14, 16, 40);
    case 'lathe': {
      const profile = [0.05, 0.32, 0.2, 0.4, 0.28, 0.16].map((radius, index) => new THREE.Vector2(radius, index * 0.2));
      return new THREE.LatheGeometry(profile, 32);
    }
    case 'extrude': {
      const shape = new THREE.Shape();
      const points = 5;
      for (let i = 0; i < points * 2; i += 1) {
        const radius = i % 2 === 0 ? 0.5 : 0.22;
        const angle = (i / (points * 2)) * Math.PI * 2;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      }
      shape.closePath();
      return new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03 });
    }
    case 'glb':
      // External models live under /models; until the asset service ships we
      // draw a labelled wireframe placeholder rather than failing the scene.
      return new THREE.BoxGeometry(1, 1, 1);
    default:
      return new THREE.BoxGeometry(1, 1, 1);
  }
}

export function buildSceneGroup(source: unknown): THREE.Group {
  const spec = parseSceneSpec(source);
  const group = new THREE.Group();
  group.name = spec.title;
  group.userData = { spec_version: spec.version, skill: 'three-scenespec' };
  spec.nodes.forEach((node, index) => {
    const mesh = new THREE.Mesh(
      geometryFor(node.geometry),
      new THREE.MeshStandardMaterial({
        color: node.color ?? PALETTE[index % PALETTE.length],
        metalness: 0.15,
        roughness: 0.55,
        transparent: node.geometry === 'glb',
        opacity: node.geometry === 'glb' ? 0.45 : 1,
        wireframe: node.geometry === 'glb',
      }),
    );
    mesh.name = node.id;
    mesh.userData = { label: node.label ?? node.id, geometry: node.geometry, asset: node.asset ?? '' };
    mesh.position.set(node.position[0], node.position[1], node.position[2]);
    if (node.rotation) mesh.rotation.set(node.rotation[0], node.rotation[1], node.rotation[2]);
    if (node.scale) mesh.scale.set(node.scale[0], node.scale[1], node.scale[2]);
    group.add(mesh);
  });
  return group;
}

/**
 * Resolve `geometry: "glb"` nodes from the local asset service under /models.
 * The schema only accepts /assets or /models paths without `..`, so the loader
 * never reaches an arbitrary origin. A failed load keeps the wireframe
 * placeholder instead of breaking the whole scene.
 */
export async function attachExternalAssets(group: THREE.Group, source: unknown): Promise<string[]> {
  const spec = parseSceneSpec(source);
  const loader = new GLTFLoader();
  const loaded: string[] = [];
  await Promise.all(
    spec.nodes
      .filter((node) => node.geometry === 'glb' && node.asset)
      .map(async (node) => {
        const placeholder = group.getObjectByName(node.id);
        if (!placeholder) return;
        try {
          const gltf = await loader.loadAsync(node.asset as string);
          const model = gltf.scene;
          const rawBox = new THREE.Box3().setFromObject(model);
          const rawSize = rawBox.getSize(new THREE.Vector3());
          const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z) || 1;
          const ratio = 1 / maxDim;
          const center = rawBox.getCenter(new THREE.Vector3());
          model.scale.setScalar(ratio);
          model.position.copy(center.clone().multiplyScalar(-ratio));
          const wrap = new THREE.Group();
          wrap.name = node.id;
          wrap.userData = { ...placeholder.userData, loaded: true, asset: node.asset };
          wrap.position.copy(placeholder.position);
          if (node.rotation) wrap.rotation.set(node.rotation[0], node.rotation[1], node.rotation[2]);
          if (node.scale) wrap.scale.set(node.scale[0], node.scale[1], node.scale[2]);
          wrap.add(model);
          group.remove(placeholder);
          group.add(wrap);
          loaded.push(node.id);
        } catch {
          // Keep the labelled placeholder; the asset may not be installed yet.
        }
      }),
  );
  return loaded;
}

export async function renderSceneGlb(source: unknown): Promise<Blob> {
  const group = buildSceneGroup(source);
  await attachExternalAssets(group, source);
  const exporter = new GLTFExporter();
  const result = await exporter.parseAsync(group, { binary: true, onlyVisible: true });
  return new Blob([result as ArrayBuffer], { type: 'model/gltf-binary' });
}

export function sceneFilename(title: string, extension = 'glb'): string {
  const clean = title.replace(/[\\/:*?"<>|]/g, '').trim() || '3D课件';
  return `${clean.slice(0, 80)}.${extension}`;
}

/**
 * Render a 640×360 poster for the lesson package. This is a local offscreen
 * canvas, not a server render; a WebGL failure is surfaced to the caller so
 * the ZIP can still ship without a poster.
 */
export async function renderScenePoster(source: unknown, width = 640, height = 360): Promise<Blob> {
  if (typeof document === 'undefined') throw new Error('海报渲染需要浏览器环境');
  const spec = parseSceneSpec(source);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(spec.background);
  const camera = new THREE.PerspectiveCamera(spec.camera.fov, width / height, 0.1, 200);
  camera.position.set(...spec.camera.position);
  camera.lookAt(new THREE.Vector3(...spec.camera.target));
  scene.add(new THREE.HemisphereLight(0xffffff, 0x334155, 2.0));
  const sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.position.set(3, 6, 4);
  scene.add(sun);
  const group = buildSceneGroup(spec);
  scene.add(group);
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.render(scene, camera);
  try {
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('海报编码失败'))), 'image/png');
    });
  } finally {
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
        else object.material.dispose();
      }
    });
    renderer.dispose();
  }
}

export default function ScenePreview({ spec }: { spec: unknown }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    group: THREE.Group;
  } | null>(null);
  const focusAnim = useRef(0);
  const [error, setError] = useState<string | null>(null);
  const [activeStep, setActiveStep] = useState(0);
  const [physicsOn, setPhysicsOn] = useState(true);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    let parsed: SceneSpec;
    try {
      parsed = parseSceneSpec(spec);
    } catch (err) {
      setError((err as Error).message);
      return undefined;
    }
    setError(null);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(parsed.background);
    const camera = new THREE.PerspectiveCamera(parsed.camera.fov, 1, 0.1, 200);
    camera.position.set(parsed.camera.position[0], parsed.camera.position[1], parsed.camera.position[2]);
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight || 420);
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x334155, 2.0));
    const sun = new THREE.DirectionalLight(0xffffff, 2.4);
    sun.position.set(3, 6, 4);
    scene.add(sun);
    const grid = new THREE.GridHelper(10, 20, 0x64748b, 0x334155);
    if (grid.material instanceof THREE.Material) grid.material.opacity = 0.35;
    scene.add(grid);

    const group = buildSceneGroup(parsed);
    scene.add(group);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(parsed.camera.target[0], parsed.camera.target[1], parsed.camera.target[2]);
    controls.enableDamping = true;
    sceneRef.current = { camera, controls, group };
    void attachExternalAssets(group, parsed).catch(() => {
      // Placeholders are already in the scene; nothing else to do.
    });

    let simulation: PhysicsSimulation | null = null;
    let disposed = false;
    if (parsed.physics?.enabled && physicsOn) {
      void createPhysicsSimulation(parsed, group)
        .then((created) => {
          if (disposed) created.dispose();
          else simulation = created;
        })
        .catch(() => {
          // The scene still renders statically if Rapier/WASM is unavailable.
        });
    }

    const resize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight || 420;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    let raf = 0;
    const loop = () => {
      simulation?.step(1 / 60);
      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      disposed = true;
      simulation?.dispose();
      cancelAnimationFrame(raf);
      cancelAnimationFrame(focusAnim.current);
      sceneRef.current = null;
      observer.disconnect();
      controls.dispose();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
          else object.material.dispose();
        }
      });
      renderer.dispose();
      container.removeChild(renderer.domElement);
    };
  }, [spec, physicsOn]);

  // Camera focus per teaching step: frame the nodes a step names, with a short
  // ease-in-out move so a class can follow the transition.
  useEffect(() => {
    const ctx = sceneRef.current;
    if (!ctx) return undefined;
    let parsed: SceneSpec;
    try {
      parsed = parseSceneSpec(spec);
    } catch {
      return undefined;
    }
    const step = parsed.steps[activeStep];
    if (!step) return undefined;
    const box = new THREE.Box3();
    let found = false;
    for (const id of step.focus) {
      const target = ctx.group.getObjectByName(id);
      if (!target) continue;
      box.expandByObject(target);
      found = true;
    }
    if (!found || box.isEmpty()) return undefined;
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const radius = Math.max(size.length() / 2, 0.6);
    const direction = new THREE.Vector3().subVectors(ctx.camera.position, ctx.controls.target);
    if (direction.lengthSq() < 1e-6) direction.set(0, 1, 4);
    direction.normalize();
    const fromPosition = ctx.camera.position.clone();
    const fromTarget = ctx.controls.target.clone();
    const toPosition = center.clone().add(direction.multiplyScalar(radius * 3.4));
    const toTarget = center.clone();
    const startedAt = performance.now();
    const duration = 650;
    cancelAnimationFrame(focusAnim.current);
    const tick = () => {
      const t = Math.min(1, (performance.now() - startedAt) / duration);
      const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      ctx.camera.position.lerpVectors(fromPosition, toPosition, eased);
      ctx.controls.target.lerpVectors(fromTarget, toTarget, eased);
      ctx.controls.update();
      if (t < 1) focusAnim.current = requestAnimationFrame(tick);
    };
    focusAnim.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(focusAnim.current);
  }, [activeStep, spec]);

  let steps: SceneSpec['steps'] = [];
  let hasPhysics = false;
  try {
    const parsed = parseSceneSpec(spec);
    steps = parsed.steps;
    hasPhysics = Boolean(parsed.physics?.enabled);
  } catch {
    steps = [];
  }

  return (
    <div>
      {error ? (
        <div style={{ color: '#f87171', padding: 12 }}>场景描述未通过契约校验：{error}</div>
      ) : (
        <div ref={containerRef} style={{ width: '100%', height: 420, borderRadius: 8, overflow: 'hidden' }} />
      )}
      {hasPhysics && (
        <button
          type="button"
          onClick={() => setPhysicsOn((value) => !value)}
          style={{
            marginTop: 10,
            padding: '6px 10px',
            borderRadius: 6,
            border: '1px solid #334155',
            background: physicsOn ? 'rgba(37,99,235,0.15)' : 'transparent',
            color: 'inherit',
            cursor: 'pointer',
          }}
        >
          物理模拟：{physicsOn ? '开（Rapier）' : '关'}
        </button>
      )}
      {steps.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <div style={{ marginBottom: 6, fontWeight: 600 }}>教学步骤</div>
          {steps.map((step, index) => (
            <button
              key={`${step.title}-${index}`}
              type="button"
              onClick={() => setActiveStep(index)}
              style={{
                display: 'block',
                width: '100%',
                textAlign: 'left',
                padding: '8px 10px',
                marginBottom: 6,
                borderRadius: 6,
                border: index === activeStep ? '1px solid #2563eb' : '1px solid #334155',
                background: index === activeStep ? 'rgba(37,99,235,0.15)' : 'transparent',
                color: 'inherit',
                cursor: 'pointer',
              }}
            >
              <strong>
                {index + 1}. {step.title}
              </strong>
              <div style={{ opacity: 0.8, fontSize: 13 }}>{step.instruction}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
