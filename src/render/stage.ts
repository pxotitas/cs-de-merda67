import { BasicShadowMap, DirectionalLight, Fog, HemisphereLight, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import type { GameMap } from '../map/types';
import { createSky } from './sky';

const RETRO_LINES = 480;

export interface Resolution {
  scale: number;
  /** Desenha em 480 linhas com pixel aparente, como nos monitores da época. */
  retro: boolean;
}

export interface Stage {
  scene: Scene;
  camera: PerspectiveCamera;
  renderer: WebGLRenderer;
  setMap(map: GameMap): void;
  setShadows(on: boolean): void;
  setResolution(resolution: Resolution): void;
  render(dt: number, overlay: { scene: Scene; camera: PerspectiveCamera } | null): void;
}

export function createStage(canvas: HTMLCanvasElement): Stage {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.type = BasicShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.autoClear = false;
  renderer.info.autoReset = false;

  const scene = new Scene();
  const fog = new Fog('#ffffff');
  scene.fog = fog;
  const camera = new PerspectiveCamera(74, 1, 0.05, 300);
  camera.rotation.order = 'YXZ';

  const sun = new DirectionalLight();
  sun.position.set(26, 42, 18).multiplyScalar(2);
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.05;
  sun.shadow.bias = -0.0006;
  const ambient = new HemisphereLight();
  ambient.intensity = 1.9;
  scene.add(sun, ambient);

  const sky = createSky();
  scene.add(sky.group);

  let resolution: Resolution = { scale: 1, retro: false };
  const resize = () => {
    const ratio = resolution.retro
      ? Math.min(1, RETRO_LINES / innerHeight)
      : Math.min(devicePixelRatio, 2) * resolution.scale;
    canvas.style.imageRendering = resolution.retro ? 'pixelated' : '';
    renderer.setPixelRatio(ratio);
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
    setMap({ atmosphere, halfSize }) {
      sky.setAtmosphere(atmosphere);
      fog.color.set(atmosphere.horizon);
      [fog.near, fog.far] = atmosphere.fog;
      sun.color.set(atmosphere.sun);
      sun.intensity = atmosphere.sunPower;
      ambient.color.set(atmosphere.ambient);
      ambient.groundColor.set(atmosphere.bounce);

      const reach = Math.hypot(...halfSize) + 6;
      Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 5, far: 220 });
      sun.shadow.camera.updateProjectionMatrix();
      renderer.shadowMap.needsUpdate = true;
    },
    setShadows(on) {
      sun.castShadow = on;
      renderer.shadowMap.enabled = on;
      renderer.shadowMap.needsUpdate = on;
    },
    setResolution(next) {
      resolution = next;
      resize();
    },
    render(dt, overlay) {
      sky.update(dt, camera.position);
      renderer.info.reset();
      renderer.clear();
      renderer.render(scene, camera);
      if (overlay) {
        overlay.camera.aspect = camera.aspect;
        overlay.camera.updateProjectionMatrix();
        renderer.clearDepth();
        renderer.render(overlay.scene, overlay.camera);
      }
    },
  };
}
