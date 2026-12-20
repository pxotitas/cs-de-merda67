import { DataArrayTexture, Mesh, OrthographicCamera, Scene, WebGLRenderTarget, type ShaderMaterial, type WebGLRenderer } from 'three';
import { lathe } from '../pieces/geometry';
import { ON_FOOT } from '../sim/drive';
import { weaponIndex } from '../sim/weapons';
import { mergeParts } from './arenaMeshes';
import { AvatarRig } from './avatarRig';
import { createBlockMaterial, type Lighting } from './blockMaterial';
import { rainbowAt } from './rainbow';
import { characterGeometry, characterMounts } from './characterModel';

const SIZE = 256;
/** Corpo inteiro mais o prato. */
const VIEW = { half: 1.24, middle: 1.1, tilt: 0.2 };
/** Voltas por segundo, como num micro-ondas. */
const TURN = 0.22;
const STUDIO = { sky: 0.75, bounce: 0.55, sun: 0.65 };

/** Gira um bicho num prato e desenha numa tela pequena. Usa a placa de vídeo do jogo, sem abrir outro contexto. */
export class Turntable {
  private readonly target = new WebGLRenderTarget(SIZE, SIZE, { samples: 4 });
  private readonly pixels = new Uint8Array(SIZE * SIZE * 4);
  private readonly camera = new OrthographicCamera(-VIEW.half, VIEW.half, VIEW.half, -VIEW.half, 0, 12);
  private readonly scene = new Scene();
  private readonly rig = new AvatarRig();
  private readonly body: Mesh;
  private readonly plate: Mesh;
  private character = -1;

  constructor(private readonly renderer: WebGLRenderer, private readonly lighting: Lighting, skins: DataArrayTexture) {
    const cloth: ShaderMaterial = createBlockMaterial(lighting, { bones: this.rig.matrices, textures: skins });
    this.body = new Mesh(undefined, cloth);
    this.body.frustumCulled = false;
    this.plate = new Mesh(mergeParts([
      { geometry: lathe([[0, -0.07], [0.5, -0.07], [0.86, -0.02], [0.86, 0.0], [0, 0.0]], 18), material: 'wool_white' },
    ]), createBlockMaterial(lighting, {}));
    this.scene.add(this.body, this.plate);
    const reach = 5;
    this.camera.position.set(0, VIEW.middle + Math.sin(VIEW.tilt) * reach, Math.cos(VIEW.tilt) * reach);
    this.camera.lookAt(0, VIEW.middle, 0);
  }

  /** seconds: há quanto tempo está girando. */
  draw(character: number, seconds: number, dt: number, context: CanvasRenderingContext2D): void {
    if (character !== this.character) {
      this.character = character;
      this.body.geometry = characterGeometry(character, 'blue');
      this.rig.wear(characterMounts(character));
    }
    this.rig.update({ id: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, speed: 0, grounded: true, crouched: false, dead: false, sitting: -1, heading: 0, ride: ON_FOOT, seat: 0, lean: 0, drift: 0, boosting: false, starred: false, spinning: false, reloading: false, weapon: weaponIndex('peixeira') }, 0, dt);
    this.body.rotation.y = this.plate.rotation.y = Math.PI - 0.45 + seconds * TURN * Math.PI * 2;

    const { renderer, lighting } = this;
    rainbowAt(seconds, lighting.rainbow.value);
    const before = (['sky', 'bounce', 'sun'] as const).map((name) => [name, lighting[name].value.clone()] as const);
    for (const [name] of before) lighting[name].value.setScalar(STUDIO[name]);
    renderer.setRenderTarget(this.target);
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.render(this.scene, this.camera);
    renderer.readRenderTargetPixels(this.target, 0, 0, SIZE, SIZE, this.pixels);
    renderer.setRenderTarget(null);
    renderer.setClearColor(0, 1);
    for (const [name, value] of before) lighting[name].value.copy(value);

    const image = context.createImageData(SIZE, SIZE);
    for (let y = 0; y < SIZE; y++) image.data.set(this.pixels.subarray((SIZE - 1 - y) * SIZE * 4, (SIZE - y) * SIZE * 4), y * SIZE * 4);
    context.putImageData(image, 0, 0);
  }
}
