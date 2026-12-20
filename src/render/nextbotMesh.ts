import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, type Vector3 } from 'three';
import { NEXTBOT_STATE, type NextbotView } from '../combat/nextbot';
import { POSTER_SIZE } from '../map/posters';
import type { PictureMaterial } from './materials';

const CHASE = 14;
const SIZE = 2.2;
const GROW = 1.6;
const SHAKE = { leaving: 0.09, chasing: 0.035 };
const HOP = { speed: 9.5, height: 0.22 };
/** Passeando, pula mais devagar e mais baixo. */
const STROLL = 0.45;
/** Distância em que é outro quadro que saiu, e não o mesmo correndo. */
const JUMP = 6;

/** A imagem em pé, sempre de frente pra quem olha, aos pulinhos. */
export class NextbotMesh {
  readonly group = new Group();
  private readonly sheet: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private frames: readonly Mesh[] = [];
  private images: readonly PictureMaterial[] = [];
  private size = 0;

  constructor(private readonly pictures: ReadonlyMap<PictureMaterial, MeshBasicMaterial>) {
    this.sheet = new Mesh(new PlaneGeometry(1, 1).translate(0, 0.5, 0), new MeshBasicMaterial());
    this.group.add(this.sheet);
    this.group.visible = false;
  }

  /** frames: a imagem de cada quadro na parede, na ordem do sorteio. */
  setMap(frames: readonly Mesh[], images: readonly PictureMaterial[]): void {
    this.frames = frames;
    this.images = images;
    this.group.visible = false;
  }

  update(view: NextbotView | null, eye: Vector3, dt: number, seconds: number): void {
    // Enquanto ele está solto, a moldura fica vazia.
    this.frames.forEach((frame, i) => (frame.visible = view?.[3] !== i));
    const { position, rotation } = this.group;
    const appearing = view !== null && (!this.group.visible || Math.hypot(view[0] - position.x, view[2] - position.z) > JUMP);
    this.group.visible = view !== null;
    if (!view) return;
    const [x, y, z, poster, state] = view;
    if (appearing) {
      this.size = POSTER_SIZE;
      this.sheet.material = this.pictures.get(this.images[poster])!;
      position.set(x, y, z);
    }
    const ease = 1 - Math.exp(-CHASE * dt);
    position.set(position.x + (x - position.x) * ease, position.y + (y - position.y) * ease, position.z + (z - position.z) * ease);
    this.size = Math.min(SIZE, this.size + GROW * dt);
    const chasing = state !== NEXTBOT_STATE.leaving;
    const calm = state === NEXTBOT_STATE.strolling ? STROLL : 1;
    const shake = chasing ? SHAKE.chasing : SHAKE.leaving;
    const hop = chasing ? Math.abs(Math.sin(seconds * HOP.speed * calm)) * calm : 0;
    this.sheet.position.set(Math.sin(seconds * 71) * shake, hop * HOP.height + Math.sin(seconds * 83) * shake * 0.5, 0);
    this.sheet.scale.set(this.size * (1.08 - hop * 0.12), this.size * (0.94 + hop * 0.12), 1);
    rotation.set(0, Math.atan2(eye.x - position.x, eye.z - position.z), chasing ? Math.sin(seconds * HOP.speed * calm) * 0.09 : Math.sin(seconds * 47) * 0.04);
  }
}
