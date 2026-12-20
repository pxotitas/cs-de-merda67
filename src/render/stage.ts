import { Fog, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import type { GameMap } from '../map/types';
import { loadBlocks, type Assets, type Detail } from './assets';
import { Avatars } from './avatars';
import { Backdrop } from './backdrop';
import { applyAtmosphere, createBlockMaterial, createLighting, fogFor, applyLook } from './blockMaterial';
import { createMapMesh, disposeMapMesh, type MapMesh } from './mapMesh';
import { Effects } from './effects';
import { nightAt } from '../sim/daylight';
import { drawIcons, type Icons } from './icons';
import { QUALITY, type Graphics } from './quality';
import { computeViewport, type ResolutionOptions, type Viewport } from './resolution';
import { ArenaMeshes } from './arenaMeshes';
import { Blasts } from './blasts';
import { FlagMeshes } from './flagMeshes';
import { GunMeshes } from './gunMeshes';
import { ObjectiveMeshes } from './objectiveMeshes';
import { PetMeshes } from './petMeshes';
import { ROAMER_PICTURES } from './materials';
import { NextbotMesh } from './nextbotMesh';
import { RaceMeshes } from './raceMeshes';
import { Ghosts } from './ghosts';
import { RideMeshes } from './rideMeshes';
import { SnackMeshes } from './snacks';
import { SkyBeam } from './skyBeam';
import { Turntable } from './turntable';
import { rainbowAt } from './rainbow';
import { createSky } from './sky';
import { SunShadow } from './sun';
import { ViewModel } from './viewModel';

const FOV = 74;
/** Fatia do buffer de profundidade só da arma: fica na frente sem precisar limpar nada. */
const WEAPON_DEPTH = 0.02;
const MAX_IN_FLIGHT = 2;

export class Stage {
  readonly camera = new PerspectiveCamera(FOV, 1, 0.05, 230);
  readonly renderer: WebGLRenderer;
  readonly viewModel: ViewModel;
  readonly effects = new Effects();
  readonly avatars: Avatars;
  readonly snacks: SnackMeshes;
  readonly arena: ArenaMeshes;
  readonly objective: ObjectiveMeshes;
  readonly guns: GunMeshes;
  readonly flags: FlagMeshes;
  readonly pets: PetMeshes;
  readonly rides: RideMeshes;
  readonly ghosts = new Ghosts();
  readonly race: RaceMeshes;
  readonly nextbot: NextbotMesh;
  readonly roamers: readonly NextbotMesh[];
  readonly blasts = new Blasts();
  viewport: Viewport;
  private readonly scene = new Scene();
  private readonly lighting;
  private readonly materials;
  private readonly shadow = new SunShadow(QUALITY.médio.shadowSize);
  readonly backdrop = new Backdrop();
  readonly beam = new SkyBeam();
  private mesh: MapMesh | null = null;
  private map: GameMap | null = null;
  private viewDistance = Infinity;
  night = 0;
  private readonly fog = new Fog('#ffffff');
  private readonly inFlight: WebGLSync[] = [];

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly assets: Assets,
    antialias: boolean,
    private resolution: ResolutionOptions,
    private detail: Detail,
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
      outer: createBlockMaterial(this.lighting, { world: true }),
      glass: createBlockMaterial(this.lighting, { world: true, cutout: true }),
    };
    this.viewModel = new ViewModel(createBlockMaterial(this.lighting, {}), createBlockMaterial(this.lighting, { textures: assets.skins }));
    this.avatars = new Avatars(this.lighting, assets.skins);
    this.snacks = new SnackMeshes(this.materials.solid);
    this.arena = new ArenaMeshes(this.materials.solid, this.materials.glass);
    this.objective = new ObjectiveMeshes(this.materials.solid);
    this.guns = new GunMeshes(this.materials.solid);
    this.pets = new PetMeshes(this.materials.solid);
    this.rides = new RideMeshes(this.materials.solid);
    this.race = new RaceMeshes(this.materials.solid);
    this.nextbot = new NextbotMesh(this.assets.pictures);
    this.roamers = ROAMER_PICTURES.map(() => new NextbotMesh(this.assets.pictures));
    for (const roamer of this.roamers) roamer.setMap([], ROAMER_PICTURES);
    this.flags = new FlagMeshes(this.materials.solid);
    this.backdrop.setStickers(assets.sun, assets.moon);
    this.scene.add(this.backdrop.mesh, this.snacks.group, this.arena.group, this.objective.group, this.guns.group, this.flags.group, this.pets.group, this.rides.group, this.ghosts.group, this.race.group, this.nextbot.group, ...this.roamers.map(({ group }) => group), this.blasts.group, this.avatars.group, this.effects.group, this.beam.group);
    this.scene.fog = this.fog;
    this.viewport = this.resize();
  }

  /** Precisa vir antes do primeiro mapa: usa uma luz neutra de estúdio. */
  drawIcons(): Icons {
    this.lighting.sky.value.setScalar(1.5);
    this.lighting.bounce.value.setScalar(1.1);
    this.lighting.sun.value.setScalar(1.3);
    return drawIcons(this.renderer, this.lighting, this.assets.skins);
  }

  private table: Turntable | null = null;

  /** Só existe pra quem passa o mouse num personagem. */
  get turntable(): Turntable {
    return (this.table ??= new Turntable(this.renderer, this.lighting, this.assets.skins));
  }

  setMap(map: GameMap, seed: number): void {
    if (this.mesh) disposeMapMesh(this.mesh);
    const mesh = createMapMesh(map, this.assets, this.materials, seed);
    this.mesh = mesh;
    this.map = map;
    this.snacks.set(map.snacks);
    this.arena.setMap(map);
    this.nextbot.setMap(mesh.posters.meshes, mesh.posters.images);
    this.rides.setMap(map);
    this.ghosts.clear();
    this.race.setMap(map);
    this.blasts.clear();
    this.pets.clear();
    this.beam.clear();
    this.setNight(nightAt(Date.now()));
    this.lighting.fogRange.value = [...map.atmosphere.fog];
    this.castShadow();
    this.backdrop.capture(this.renderer, [createSky(map.atmosphere)]);
    this.scene.add(mesh.group);
    this.applyFog();
    // Manda tudo pra placa de vídeo agora, senão o primeiro giro de câmera engasga.
    this.renderer.compile(this.scene, this.camera);
  }

  setNight(night: number): void {
    this.night = night;
    if (!this.map) return;
    applyAtmosphere(this.lighting, this.map.atmosphere, this.map.indoor ? 0 : night);
    this.backdrop.setNight(night);
    this.blasts.setNight(night);
    this.fog.color.copy(this.lighting.fogColor.value);
    this.backdrop.setHaze(this.lighting.fogColor.value, 1 - this.lighting.fogRange.value[1] / this.map.atmosphere.fog[1]);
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
    this.fog.color.copy(this.lighting.fogColor.value);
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

  /** zoom em vezes: 1 é a visão normal. */
  setZoom(zoom: number): void {
    const fov = (Math.atan(Math.tan((FOV * Math.PI) / 360) / zoom) * 360) / Math.PI;
    if (Math.abs(fov - this.camera.fov) < 0.01) return;
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
  }

  setLook({ graphics, shadows, pirate: fried }: { graphics: Graphics; shadows: boolean; pirate: boolean }): void {
    const { detail, shadowSize, shadowTaps, anisotropy, wind } = QUALITY[graphics];
    const look = { shadows, shadowTaps, wind, fried };
    const { solid, cutout, outer, glass } = this.materials;
    for (const material of [solid, cutout]) applyLook(material, look);
    applyLook(glass, { ...look, wind: false });
    applyLook(outer, { ...look, shadows: false });
    this.viewModel.setLook({ ...look, shadows: false });
    this.avatars.setLook(look);
    this.backdrop.setFried(fried);
    if (detail !== this.detail) void this.changeDetail(detail, anisotropy);
    for (const texture of [this.assets.blocks, this.assets.skins]) {
      if (texture.anisotropy === anisotropy) continue;
      texture.anisotropy = anisotropy;
      texture.needsUpdate = true;
    }
    if (shadowSize === this.shadow.size) return;
    this.shadow.resize(shadowSize);
    this.lighting.shadowMap.value = this.shadow.texture;
    this.castShadow();
  }

  /** Baixa as outras texturas e troca quando chegam. Se a rede falhar, fica como estava. */
  private async changeDetail(detail: Detail, anisotropy: number): Promise<void> {
    this.detail = detail;
    const blocks = await loadBlocks(detail).catch(() => null);
    if (!blocks || detail !== this.detail) return;
    blocks.anisotropy = anisotropy;
    this.assets.blocks.dispose();
    this.assets.blocks = this.lighting.blocks.value = blocks;
  }

  private castShadow(): void {
    if (!this.mesh || !this.map) return;
    const { casters, unseen, group } = this.mesh;
    this.shadow.render(this.renderer, casters, unseen, Math.hypot(...this.map.halfSize) + 6);
    group.add(casters);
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

  render(withWeapon: boolean): void {
    const { renderer } = this;
    const gl = renderer.getContext();
    this.cullByDistance();
    this.lighting.time.value = performance.now() / 1000;
    rainbowAt(Date.now() / 1000, this.lighting.rainbow.value);
    const night = nightAt(Date.now());
    if (night !== this.night) this.setNight(night);
    this.avatars.hideBeyond(this.camera.position, this.lighting.fogRange.value[1]);
    renderer.info.reset();
    renderer.clear();
    if (withWeapon) {
      gl.depthRange(0, WEAPON_DEPTH);
      this.viewModel.render(renderer, this.camera.aspect);
    }
    gl.depthRange(withWeapon ? WEAPON_DEPTH : 0, 1);
    renderer.render(this.scene, this.camera);
  }
}
