import {
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Vector3,
  type ShaderMaterial,
  type WebGLRenderer,
} from 'three';
import { currentWeapon, type CombatState } from '../sim/combat';
import { RUN_SPEED, SPRINT, TICK_RATE } from '../sim/config';
import { FIRST_CONSUMABLE, MELEE, WEAPONS } from '../sim/weapons';
import type { PlayerState } from '../sim/types';
import type { ShotSound, WeaponKind } from '../sim/weapons';
import { applyLook, type Look } from './blockMaterial';
import { armGeometry } from './characterModel';
import { sightOf } from './sights';
import { modelOf, pairOffset, weaponGeometry } from './weaponMesh';

type Pose = readonly [x: number, y: number, z: number];
const REST: Record<WeaponKind, Pose> = {
  pistola: [0.21, -0.2, -0.6],
  submetralhadora: [0.23, -0.22, -0.58],
  fuzil: [0.23, -0.23, -0.6],
  escopeta: [0.23, -0.23, -0.6],
  sniper: [0.24, -0.25, -0.62],
  lançador: [0.27, -0.28, -0.58],
  arco: [0.25, -0.24, -0.56],
  faca: [0.26, -0.2, -0.58],
  granada: [0.27, -0.23, -0.58],
  bugiganga: [0.25, -0.23, -0.58],
  cenário: [0, 0, 0],
};
const FLASH_TIME = 0.045;
const SWING_TIME = 0.28;
/** Distância do olho até a alça ao mirar. */
const EYE_RELIEF = -0.3;
/** O arco não tem alça: deita um pouco e a flecha aponta o alvo. */
const BOW_POSE: Pose = [0.03, -0.12, -0.46];
const BOW_ROLL = -0.7;
/** Vira um pouco pro meio da tela, que é pra onde a bala vai. */
const TOE_IN = 0.07;
/** Estas não soltam clarão. */
const QUIET = new Set<ShotSound>(['silenced', 'bow', 'throw', 'knife']);

/** Arma e braços em primeira pessoa, numa cena própria pra nunca atravessarem a parede. */
export class ViewModel {
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(56, 1, 0.02, 4);
  private readonly rig = new Group();
  /** Num par de armas, cada mão golpeia sozinha. */
  private readonly rightHand = new Group();
  private readonly leftHand = new Group();
  private readonly gun: Mesh;
  private readonly offGun: Mesh;
  private readonly right: Mesh;
  private readonly left: Mesh;
  private readonly sight: Mesh;
  private readonly flash = new Group();
  /** Desligado em segunda e terceira pessoa. */
  visible = true;
  private weapon = -1;
  private stride = 0;
  private run = 0;
  private air = 0;
  private sprint = 0;
  private raise = 1;
  private recoil = 0;
  private aim = 0;
  private pull = 0;
  private swing = 0;
  private flashFor = 0;
  /** A próxima vez é da esquerda. */
  private leftTurn = false;
  private striking = this.rightHand;
  private sway = { x: 0, y: 0 };
  private lastLook = { yaw: 0, pitch: 0 };

  constructor(private readonly material: ShaderMaterial, private readonly skin: ShaderMaterial) {
    const arm = armGeometry(0);
    this.gun = new Mesh(undefined, material);
    this.offGun = new Mesh(undefined, material);
    this.sight = new Mesh(undefined, material);
    this.gun.add(this.sight);
    this.right = new Mesh(arm, skin);
    this.left = new Mesh(arm, skin);
    this.left.scale.x = -1;
    const glow = new MeshBasicMaterial({ color: '#ffd873', side: DoubleSide });
    for (const angle of [0, Math.PI / 3, (Math.PI * 2) / 3]) this.flash.add(new Mesh(new PlaneGeometry(0.13, 0.035).rotateZ(angle), glow));
    this.flash.add(new Mesh(new PlaneGeometry(0.05, 0.05), new MeshBasicMaterial({ color: '#fff6d8', side: DoubleSide })));
    this.gun.add(this.flash);
    this.rightHand.add(this.gun, this.right);
    this.leftHand.add(this.offGun, this.left);
    this.rig.add(this.rightHand, this.leftHand);
    this.scene.add(this.rig);
  }

  setLook(look: Look): void {
    for (const material of [this.material, this.skin]) applyLook(material, look);
  }

  /** Os braços usam a roupa do personagem escolhido. */
  wear(character: number): void {
    this.right.geometry.dispose();
    this.right.geometry = this.left.geometry = armGeometry(character);
  }

  /** Chamado a cada tiro do jogador daqui. Devolve o lado da mão que agiu: 1 na direita, -1 na esquerda. */
  fire(weapon: number): 1 | -1 {
    const left = this.leftTurn && pairOffset(weapon) !== null;
    this.leftTurn = !left;
    this.striking = left ? this.leftHand : this.rightHand;
    (left ? this.offGun : this.gun).add(this.flash);
    const melee = WEAPONS[weapon].slot >= MELEE;
    this.swing = melee ? SWING_TIME : 0;
    this.recoil = melee ? 0 : 1;
    this.flashFor = melee ? 0 : FLASH_TIME;
    this.flash.rotation.z = Math.random() * Math.PI;
    return left ? -1 : 1;
  }

  render(renderer: WebGLRenderer, aspect: number): void {
    if (this.camera.aspect !== aspect) {
      this.camera.aspect = aspect;
      this.camera.updateProjectionMatrix();
    }
    renderer.render(this.scene, this.camera);
  }

  /** Já está olhando pela alça: a cruz da tela pode sumir. */
  get sighted(): boolean {
    return this.visible && this.sight.visible && this.aim > 0.6;
  }

  private hold(weapon: number): void {
    if (weapon === this.weapon) return;
    this.weapon = weapon;
    const offset = pairOffset(weapon);
    this.gun.geometry = weaponGeometry(weapon, 'right');
    this.offGun.visible = offset !== null;
    if (offset !== null) this.offGun.geometry = weaponGeometry(weapon, 'left');
    this.leftTurn = false;
    this.striking = this.rightHand;
    const [y, z] = modelOf(weapon).muzzle;
    this.flash.position.set(0, y, z - 0.03);
    const sight = sightOf(weapon);
    if (sight) this.sight.geometry = sight.geometry;
    this.raise = 1;
    this.aim = 0;
    this.recoil = this.swing = this.flashFor = 0;
  }

  update(player: PlayerState, combat: CombatState, look: { yaw: number; pitch: number }, dt: number): void {
    const weapon = currentWeapon(combat);
    this.hold(combat.loadout[combat.slot]);
    const empty = weapon.slot >= FIRST_CONSUMABLE && combat.ammo[combat.slot] === 0;
    this.rig.visible = this.visible && combat.health > 0 && !(combat.zoom > 0 && weapon.scope) && !empty;

    const ease = (speed: number) => 1 - Math.exp(-speed * dt);
    const speed = Math.hypot(player.vx, player.vz);
    const pace = player.grounded ? Math.min(1, speed / RUN_SPEED) : 0;
    const sprinting = player.grounded && speed > (RUN_SPEED + SPRINT.speed) * 0.5 * weapon.speed && combat.reload === 0;
    this.run += (pace - this.run) * ease(9);
    this.air += (Number(!player.grounded) - this.air) * ease(8);
    this.sprint += (Number(sprinting) - this.sprint) * ease(9);
    this.raise -= this.raise * ease(9);
    this.recoil -= this.recoil * ease(16);
    this.aim += (Number(combat.zoom > 0) - this.aim) * ease(18);
    this.pull += ((weapon.charge > 0 ? combat.charge / (weapon.charge * TICK_RATE) : 0) - this.pull) * ease(22);
    this.swing = Math.max(0, this.swing - dt);
    this.flashFor = Math.max(0, this.flashFor - dt);
    this.stride += Math.min(speed, 8) * dt * 1.9;
    this.flash.visible = this.flashFor > 0 && !QUIET.has(weapon.sound);

    const clamp = (value: number) => Math.max(-0.05, Math.min(0.05, value));
    this.sway.x += (clamp((look.yaw - this.lastLook.yaw) * 0.5) - this.sway.x) * ease(12);
    this.sway.y += (clamp((look.pitch - this.lastLook.pitch) * -0.5) - this.sway.y) * ease(12);
    this.lastLook = { ...look };

    const breath = Math.sin(performance.now() * 0.0016) * 0.0025;
    const step = Math.sin(this.stride) * this.run;
    const bounce = Math.abs(Math.cos(this.stride)) * this.run;
    const reload = combat.reload > 0 ? 1 - combat.reload / (weapon.reload * TICK_RATE) : 0;
    const tilt = Math.sin(Math.min(1, reload * 1.15) * Math.PI) ** 0.6 || 0;
    const slash = Math.sin((this.swing / SWING_TIME) * Math.PI);
    const offset = pairOffset(this.weapon);
    // Numa arma só, o corpo todo acompanha o golpe e o coice.
    const acting = offset === null ? this.rig : this.striking;

    const [restX, restY, restZ] = REST[weapon.kind];
    const { aim } = this;
    const sight = sightOf(this.weapon);
    this.sight.visible = sight !== null && aim > 0.02;
    this.sight.scale.y = aim;
    const [aimX, aimY, aimZ] = sight ? [0, -sight.line, EYE_RELIEF] : weapon.kind === 'arco' ? BOW_POSE : REST[weapon.kind];
    const x = restX + (aimX - restX) * aim;
    const y = restY + (aimY - restY) * aim;
    const z = restZ + (aimZ - restZ) * aim + this.pull * 0.07;
    // Olhando pela alça, balanço vira mira torta.
    const loose = 1 - aim * 0.9;
    this.rig.position.set(
      x + this.sway.x * loose + step * 0.008 * loose - this.sprint * 0.05,
      y + (this.sway.y + breath - bounce * 0.008 + this.air * 0.02) * loose - this.raise * 0.3 - this.sprint * 0.03 - tilt * 0.05,
      z,
    );
    this.rig.rotation.set(
      -this.raise * 0.7 - this.sprint * 0.35 + tilt * 0.25,
      TOE_IN * (1 - aim) + this.sprint * 0.75,
      this.sprint * 0.25 + tilt * 0.4 + (weapon.kind === 'arco' ? BOW_ROLL * aim : 0),
    );

    const side = acting === this.leftHand ? -1 : 1;
    this.rightHand.position.set(0, 0, 0);
    this.leftHand.position.set(offset ?? 0, 0, 0);
    for (const hand of [this.rightHand, this.leftHand]) hand.rotation.set(0, 0, 0);
    acting.position.x -= slash * 0.16 * side;
    acting.position.y += slash * 0.04;
    acting.position.z += this.recoil * 0.055 - slash * 0.14;
    acting.rotation.x += this.recoil * 0.07 * loose - slash * 0.3;
    acting.rotation.y += slash * 0.9 * side;
    acting.rotation.z += slash * 0.5 * side;

    this.right.position.set(0.004, -0.028, 0.03);
    this.right.rotation.set(0.28, 0.22, 0);
    this.poseLeft(reload, step);
  }

  private poseLeft(reload: number, step: number): void {
    const model = modelOf(this.weapon);
    const support = model.offHand && model.support ? ([0, model.support[1], model.support[2]] as const) : model.support;
    if (!support) {
      this.left.position.set(-0.4, -0.06 + step * 0.03, 0.02);
      this.left.rotation.set(0.35, -0.25, -0.2);
      return;
    }
    if (WEAPONS[this.weapon].kind === 'faca') {
      this.left.position.set(support[0] - 0.004, -0.028, 0.03);
      this.left.rotation.set(0.28, -0.22, 0);
      return;
    }
    // Na recarga a mão desce pra buscar o pente e volta.
    const away = reload > 0.12 && reload < 0.85 ? Math.sin(((reload - 0.12) / 0.73) * Math.PI) : 0;
    const palm = new Vector3(...support).add(new Vector3(-0.012, -0.03, 0.02));
    this.left.position.set(palm.x - away * 0.06, palm.y - away * 0.24, palm.z + away * 0.14);
    this.left.rotation.set(0.42, -0.5, -0.35);
  }
}
