import {
  BasicShadowMap,
  DirectionalLight,
  Fog,
  HemisphereLight,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three';
import { createSky, HORIZON } from './sky';

export interface Stage {
  scene: Scene;
  camera: PerspectiveCamera;
  renderer: WebGLRenderer;
  setShadows(on: boolean): void;
  setResolution(scale: number): void;
  render(dt: number): void;
}

export function createStage(canvas: HTMLCanvasElement): Stage {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.type = BasicShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new Scene();
  scene.fog = new Fog(HORIZON, 45, 150);
  const camera = new PerspectiveCamera(72, 1, 0.05, 240);
  camera.rotation.order = 'YXZ';

  const sun = new DirectionalLight('#ffe9c4', 2.6);
  sun.position.set(26, 42, 18);
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.04;
  sun.shadow.bias = -0.0006;
  Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 5, far: 110 });
  scene.add(sun, new HemisphereLight('#d4ebff', '#8c7a5c', 1.9));

  const sky = createSky();
  scene.add(sky.group);

  let scale = 1;
  const resize = () => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * scale);
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize);
  resize();

  return {
    scene,
    camera,
    renderer,
    setShadows(on) {
      sun.castShadow = on;
      renderer.shadowMap.enabled = on;
      renderer.shadowMap.needsUpdate = on;
    },
    setResolution(next) {
      scale = next;
      resize();
    },
    render(dt) {
      sky.update(dt);
      renderer.render(scene, camera);
    },
  };
}
