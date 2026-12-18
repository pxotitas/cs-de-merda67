import { Fog, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import type { GameMap } from '../map/types';
import { Arms } from './arms';
import type { Assets } from './assets';
import { Avatars } from './avatars';
import { Backdrop } from './backdrop';
import { applyAtmosphere, createBlockMaterial, createLighting, fogFor, setShadowSampling } from './blockMaterial';
import { createMapMesh, disposeMapMesh, type MapMesh } from './mapMesh';
import { computeViewport, type ResolutionOptions, type Viewport } from './resolution';
import { createSky } from './sky';
import { SunShadow } from './sun';

const FOV = 74;
/** Fatia do buffer de profundidade só dos braços: ficam na frente sem precisar limpar nada. */
const ARMS_DEPTH = 0.02;
const MAX_IN_FLIGHT = 2;

export class Stage {
  readonly camera = new PerspectiveCamera(FOV, 1, 0.05, 230);
  readonly renderer: WebGLRenderer;
  readonly arms: Arms;
  readonly avatars: Avatars;
  viewport: Viewport;
  private readonly scene = new Scene();
  private readonly lighting;
  private readonly materials;
  private readonly shadow = new SunShadow();
  private readonly backdrop = new Backdrop();
  private mesh: MapMesh | null = null;
  private map: GameMap | null = null;
  private viewDistance = Infinity;
  private readonly fog = new Fog('#ffffff');
  private readonly inFlight: WebGLSync[] = [];

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly assets: Assets,
    antialias: boolean,
    private resolution: ResolutionOptions,
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias, alpha: false, stencil: false, powerPreference: 'high-performance' });
    this.renderer.autoClear = false;
    this.renderer.info.autoReset = false;
    this.camera.rotation.order = 'YXZ';

    this.lighting = createLighting(assets.blocks);
    this.lighting.shadowMap.value = this.shadow.texture;
    this.lighting.shadowMatrix.value = this.shadow.matrix;
    this.materials = {
      solid: createBlockMaterial(this.lighting, { world: true }),
      cutout: createBlockMaterial(this.lighting, { world: true, cutout: true }),
    };
    this.arms = new Arms(createBlockMaterial(this.lighting, {}));
    this.avatars = new Avatars(this.lighting);
    this.scene.add(this.backdrop.mesh, this.avatars.group);
    this.scene.fog = this.fog;
    this.viewport = this.resize();
  }

  setMap(map: GameMap, seed: number): void {
    if (this.mesh) disposeMapMesh(this.mesh);
    const mesh = createMapMesh(map, this.assets, this.materials, seed);
    this.mesh = mesh;
    this.map = map;
    applyAtmosphere(this.lighting, map.atmosphere);
    this.lighting.fogRange.value = [...map.atmosphere.fog];
    this.shadow.render(this.renderer, mesh.casters, mesh.unseen, Math.hypot(...map.halfSize) + 6);
    this.backdrop.capture(this.renderer, [createSky(map.atmosphere), mesh.distant], map.ground ? 4 : 10);
    mesh.group.add(mesh.casters);
    this.scene.add(mesh.group);
    this.applyFog();
    // Manda tudo pra placa de vídeo agora, senão o primeiro giro de câmera engasga.
    this.renderer.compile(this.scene, this.camera);
  }

  setViewDistance(distance: number): void {
    this.viewDistance = distance;
    this.applyFog();
  }

  private applyFog(): void {
    if (!this.map) return;
    const { atmosphere } = this.map;
    const range = fogFor(atmosphere, this.viewDistance);
    this.lighting.fogRange.value = range;
    [this.fog.near, this.fog.far] = range;
    this.fog.color.set(atmosphere.horizon);
    this.backdrop.setHaze(this.lighting.fogColor.value, 1 - range[1] / atmosphere.fog[1]);
  }

  /** Esconde os pedaços que a neblina já cobriu por inteiro. */
  private cullByDistance(): void {
    const { x, z } = this.camera.position;
    const far = this.lighting.fogRange.value[1];
    for (const chunk of this.mesh?.chunks ?? []) {
      const reach = chunk.geometry.boundingSphere!.radius + far;
      chunk.visible = (chunk.position.x - x) ** 2 + (chunk.position.z - z) ** 2 < reach * reach;
    }
  }

  /** Distância até o telão mais próximo que esteja na frente da câmera. */
  nearestScreen(): number {
    const forward = this.camera.getWorldDirection(this.camera.position.clone());
    return Math.min(
      ...(this.mesh?.screens ?? []).map((screen) => {
        const offset = screen.clone().sub(this.camera.position);
        return offset.dot(forward) < -2 ? Infinity : offset.length();
      }),
    );
  }

  setShadows(on: boolean): void {
    for (const material of Object.values(this.materials)) setShadowSampling(material, on);
    this.avatars.setShadows(on);
  }

  setResolution(resolution: ResolutionOptions, crisp: boolean): void {
    this.resolution = resolution;
    this.canvas.style.imageRendering = crisp ? 'pixelated' : '';
    this.resize();
  }

  resize(): Viewport {
    const viewport = computeViewport(this.resolution);
    this.viewport = viewport;
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(viewport.width, viewport.height, false);
    this.canvas.style.width = `${viewport.cssWidth}px`;
    this.canvas.style.height = `${viewport.cssHeight}px`;
    this.camera.aspect = viewport.width / viewport.height;
    this.camera.updateProjectionMatrix();
    return viewport;
  }

  /** Marca o fim de um quadro na fila da placa de vídeo. */
  markFrame(): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (fence) this.inFlight.push(fence);
    gl.flush();
  }

  /** No máximo dois quadros na fila: mais que isso só vira atraso. */
  gpuReady(): boolean {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    while (this.inFlight.length > 0 && gl.getSyncParameter(this.inFlight[0], gl.SYNC_STATUS) === gl.SIGNALED) {
      gl.deleteSync(this.inFlight.shift()!);
    }
    return this.inFlight.length < MAX_IN_FLIGHT;
  }

  render(withArms: boolean): void {
    const { renderer } = this;
    const gl = renderer.getContext();
    this.cullByDistance();
    this.avatars.hideBeyond(this.camera.position, this.lighting.fogRange.value[1]);
    renderer.info.reset();
    renderer.clear();
    if (withArms) {
      gl.depthRange(0, ARMS_DEPTH);
      this.arms.render(renderer, this.camera.aspect);
    }
    gl.depthRange(withArms ? ARMS_DEPTH : 0, 1);
    renderer.render(this.scene, this.camera);
  }
}
