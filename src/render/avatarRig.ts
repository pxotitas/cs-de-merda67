import { Matrix4, Object3D, Quaternion, Vector3 } from 'three';
import type { RemoteView } from '../net/interpolation';
import { PLAYER, RUN_SPEED } from '../sim/config';
import { WEAPONS, type WeaponKind } from '../sim/weapons';
import { BONES, type Bone } from './bones';
import { CORE, deathPose, type Death, type DeathPose } from './deathPose';
import { BODY } from './characterModel';
import { KNEE } from './sheep';
import { modelOf, pairOffset } from './weaponMesh';

/** Passos por metro andado. */
const STRIDE = 3.1;
const DOWN = new Vector3(0, -1, 0);
const RIGHT = new Vector3(1, 0, 0);
const UP = new Vector3(0, 1, 0);
/** Levou o tiro de frente, sem mais nenhuma notícia. */
const PLAIN_DEATH = { style: 'joelhos' } as const;
const ARM_WIDTH = 0.82;
/** A arma fica maior que o real, pra combinar com mãos desse tamanho. */
const GUN_SCALE = 1.3;
/** Onde a mão direita segura, a partir do quadril. */
const HOLD: Record<WeaponKind, readonly [number, number, number]> = {
  pistola: [0.08, 0.5, -0.56],
  submetralhadora: [0.17, 0.4, -0.46],
  fuzil: [0.18, 0.4, -0.46],
  escopeta: [0.18, 0.4, -0.46],
  sniper: [0.18, 0.42, -0.46],
  lançador: [0.2, 0.46, -0.4],
  arco: [0.02, 0.5, -0.34],
  faca: [0.36, 0.3, -0.42],
  granada: [0.3, 0.42, -0.42],
  bugiganga: [0.24, 0.3, -0.45],
  cenário: [0, 0, 0],
};
/** Lâmina inclinada pra cima, e quanto o golpe desce e avança. */
const BLADE_TILT = 0.5;
const SLASH = { turn: 1.5, reach: 0.22 };
/** Agachado: pernas abertas e encolhidas, até dar a altura do jogador agachado. */
const CROUCH_HIP = BODY.hip - (PLAYER.height - PLAYER.crouchHeight) * 0.84;
const CROUCH_SPLAY = 0.85;
const CROUCH_LEG = CROUCH_HIP / Math.cos(CROUCH_SPLAY) / BODY.hip;

/** Sentado: coxa deitada no assento, joelhos abertos, canela pendurada balançando devagar e costas no encosto. */
const SIT = { thigh: 1.5, splay: 0.16, shin: -1.4, swing: 0.16, pace: 2.2, recline: 0.06 };

/** Onde cada mão segura o volante, a partir do quadril. */
const WHEEL = [0.16, 0.3, -0.56] as const;
/** De carona, as mãos descansam no joelho. */
const LAP = [0.15, 0.12, -0.36] as const;
/** Na janela, a mão que sobra segura a beirada do teto: altura e distância pra dentro do carro. */
const RAIL = { up: 0.34, inward: 0.5 };

/** O que as mãos fazem: arma, volante, joelho, ou arma numa e o carro na outra. */
export type Hands = 'gun' | 'wheel' | 'lap' | 'window';

/** Esqueleto de um boneco: recebe o que o jogador está fazendo e devolve as matrizes dos ossos. */
export class AvatarRig {
  readonly matrices: Matrix4[];
  /** Arma na mão, no mesmo espaço do corpo. */
  readonly weapon = new Object3D();
  /** A segunda arma de um par. */
  readonly offWeapon = new Object3D();
  private readonly root = new Object3D();
  /** Gira as pernas pro lado do assento enquanto o tronco segue a mira. */
  private readonly hips = new Object3D();
  private readonly joints = Object.fromEntries(BONES.map((name) => [name, new Object3D()])) as Record<Bone, Object3D>;
  private phase = 0;
  private run = 0;
  private crouch = 0;
  private sit = 0;
  private idle = 0;
  private air = 0;
  private lean = 0;
  /** Segundos desde que morreu, ou -1 vivo. */
  private dying = -1;
  private death: Death | null = null;
  private wasDead = false;
  private kick = 0;
  private leftKick = 0;
  private leftTurn = false;
  private held = -1;

  constructor() {
    const { torso, head, armLeft, armRight, legLeft, legRight, shinLeft, shinRight } = this.joints;
    this.matrices = BONES.map((name) => this.joints[name].matrixWorld);
    this.root.add(torso, this.hips);
    this.hips.add(legLeft, legRight);
    legLeft.add(shinLeft);
    legRight.add(shinRight);
    shinLeft.position.y = shinRight.position.y = -KNEE;
    torso.add(head, armLeft, armRight, this.weapon, this.offWeapon);
    head.position.y = BODY.neck;
    armLeft.position.set(-BODY.shoulderWidth, BODY.shoulder, 0);
    armRight.position.set(BODY.shoulderWidth, BODY.shoulder, 0);
    legLeft.position.x = -BODY.hipWidth;
    legRight.position.x = BODY.hipWidth;
    armLeft.scale.set(ARM_WIDTH, 1, ARM_WIDTH);
    armRight.scale.copy(armLeft.scale);
    this.weapon.scale.setScalar(GUN_SCALE);
    this.offWeapon.scale.setScalar(GUN_SCALE);
    for (const joint of Object.values(this.joints)) joint.rotation.order = 'YXZ';
  }

  /** Num par de armas as mãos se revezam. Devolve true quando a vez foi da esquerda. */
  fire(): boolean {
    const left = this.leftTurn && this.held >= 0 && pairOffset(this.held) !== null;
    this.leftTurn = !left;
    if (left) this.leftKick = 1;
    else this.kick = 1;
    return left;
  }

  /** Como vai cair. Pode chegar um pouco antes ou depois da notícia de que morreu. */
  die(death: Death): void {
    this.death = death;
  }

  /** forward: quanto do movimento é pra frente (1) ou pra trás (-1). seat: pra onde o assento está virado, ou null em pé. */
  update({ speed, grounded, crouched, yaw, pitch, dead, weapon }: RemoteView, forward: number, dt: number, seat: number | null = null, hands: Hands = 'gun'): void {
    const ease = (rate: number) => 1 - Math.exp(-rate * dt);
    const pace = Math.min(1.2, speed / RUN_SPEED);
    this.run += ((grounded ? pace : 0) - this.run) * ease(12);
    const seated = seat !== null && !dead;
    this.crouch += (Number(crouched && !seated) - this.crouch) * ease(16);
    this.sit += (Number(seated) - this.sit) * ease(10);
    this.idle += dt;
    if (seated) this.hips.rotation.y = seat - yaw;
    else if (this.sit < 0.05) this.hips.rotation.y = 0;
    this.air += (Number(!grounded) - this.air) * ease(12);
    this.lean += ((grounded ? pace * forward : 0) - this.lean) * ease(8);
    this.dying = dead ? Math.max(0, this.dying) + dt : -1;
    if (!dead && this.death && this.dying < 0 && this.wasDead) this.death = null;
    this.wasDead = dead;
    this.kick *= Math.exp(-14 * dt);
    this.leftKick *= Math.exp(-14 * dt);
    if (weapon !== this.held) {
      this.held = weapon;
      this.leftTurn = false;
    }
    this.phase += speed * dt * STRIDE * (forward < -0.3 ? -1 : 1);

    const { torso, head, legLeft, legRight, shinLeft, shinRight } = this.joints;
    const { run, crouch, sit, air } = this;
    const swing = Math.sin(this.phase);

    const hop = Math.abs(Math.cos(this.phase)) * run * 0.06 * (1 - crouch);
    const hip = BODY.hip + (CROUCH_HIP - BODY.hip) * Math.min(1, crouch + sit) + hop;
    for (const [leg, shin, side] of [[legLeft, shinLeft, -1], [legRight, shinRight, 1]] as const) {
      leg.position.y = hip;
      leg.scale.y = 1 + (CROUCH_LEG - 1) * crouch;
      leg.rotation.x = swing * side * run * (0.95 - crouch * 0.6) + crouch * CROUCH_SPLAY * side + air * (side > 0 ? 0.7 : -0.35) + sit * SIT.thigh;
      leg.rotation.y = -side * sit * SIT.splay;
      shin.rotation.x = sit * (SIT.shin + Math.sin(this.idle * SIT.pace + side) * SIT.swing);
    }

    const bend = this.lean * 0.12 + crouch * 0.22 - sit * SIT.recline;
    torso.position.y = hip;
    torso.rotation.set(-bend + pitch * 0.12, swing * run * 0.12, Math.cos(this.phase) * run * 0.04);
    head.rotation.set(pitch * 0.7 + bend, -swing * run * 0.12, -Math.cos(this.phase) * run * 0.05);
    if (hands === 'wheel' || hands === 'lap') this.rest(hands === 'wheel' ? WHEEL : LAP);
    else this.aim(weapon, pitch, bend, swing * run);
    if (hands === 'window' && seat !== null && !modelOf(weapon).support) this.holdRail(seat - yaw);
    this.root.quaternion.identity();
    this.root.position.set(0, 0, 0);
    if (dead) this.collapse(yaw);
    this.root.updateMatrixWorld(true);
  }

  private reach(joint: Object3D, target: Vector3): void {
    const way = target.clone().sub(joint.position);
    joint.scale.y = way.length() / BODY.arm;
    joint.quaternion.setFromUnitVectors(DOWN, way.normalize());
  }

  /** A queda manda em tudo: deita em volta do meio do corpo, e não dos pés. */
  private collapse(yaw: number): void {
    const { style, way } = this.death ?? { ...PLAIN_DEATH, way: yaw + Math.PI };
    const pose = deathPose(style, this.dying);
    const local = way - yaw;
    const along = new Vector3(-Math.sin(local), 0, -Math.cos(local));
    this.root.quaternion.setFromAxisAngle(UP.clone().cross(along), pose.tilt).multiply(new Quaternion().setFromAxisAngle(UP, pose.spin));
    const middle = new Vector3(0, CORE - pose.sink, 0);
    this.root.position.copy(along).multiplyScalar(pose.slide).setY(pose.core - pose.sink).sub(middle.applyQuaternion(this.root.quaternion));
    this.loosen(pose);
  }

  private loosen({ bend, head: nod, arms, thighs, shins, sink }: DeathPose): void {
    const { torso, head, armLeft, armRight, legLeft, legRight, shinLeft, shinRight } = this.joints;
    torso.position.y = BODY.hip - sink;
    torso.rotation.set(-bend, 0, 0);
    head.rotation.set(nod, 0, nod * 0.3);
    [armLeft, armRight].forEach((arm, i) => {
      arm.scale.y = 1;
      arm.rotation.set(arms[i][0], 0, arms[i][1]);
    });
    [legLeft, legRight].forEach((leg, i) => {
      leg.position.y = BODY.hip - sink;
      leg.scale.y = 1;
      leg.rotation.set(thighs[i], 0, 0);
    });
    [shinLeft, shinRight].forEach((shin, i) => (shin.rotation.x = shins[i]));
  }

  /** inward: pra que lado fica o carro, a partir de onde a pessoa olha. */
  private holdRail(inward: number): void {
    this.reach(this.joints.armLeft, new Vector3(-Math.sin(inward) * RAIL.inward, RAIL.up, -Math.cos(inward) * RAIL.inward));
  }

  private rest([x, y, z]: readonly [number, number, number]): void {
    this.reach(this.joints.armLeft, new Vector3(-x, y, z));
    this.reach(this.joints.armRight, new Vector3(x, y, z));
  }

  /** Aponta a arma pra mira e estica os braços até ela. */
  private aim(weapon: number, pitch: number, bend: number, bob: number): void {
    const { armLeft, armRight } = this.joints;
    const { support } = modelOf(weapon);
    const shoulder = new Vector3(0, BODY.shoulder, 0);
    const tilt = pitch * 0.88 + bend;
    const { kind } = WEAPONS[weapon];
    const blade = kind === 'faca';
    const hold = (joint: Object3D, kick: number, offset: number) => {
      const grip = new Vector3(...HOLD[kind]).sub(shoulder);
      grip.x += offset * GUN_SCALE;
      grip.z += kick * (blade ? -SLASH.reach : 0.08);
      grip.y += bob * 0.015;
      grip.applyAxisAngle(RIGHT, tilt).add(shoulder);
      joint.position.copy(grip);
      joint.rotation.set(tilt + (blade ? BLADE_TILT - kick * SLASH.turn : kick * 0.14), 0, 0);
      return grip;
    };
    const grip = hold(this.weapon, this.kick, 0);

    this.reach(armRight, grip.clone().add(new Vector3(0.02, -0.05, 0.02)));
    const offset = pairOffset(weapon);
    if (offset !== null) {
      this.reach(armLeft, hold(this.offWeapon, this.leftKick, offset).add(new Vector3(-0.02, -0.05, 0.02)));
    } else if (support) {
      const hand = new Vector3(...support).multiplyScalar(GUN_SCALE).applyEuler(this.weapon.rotation);
      this.reach(armLeft, hand.add(grip).add(new Vector3(-0.05, -0.06, 0)));
    } else {
      armLeft.scale.y = 1;
      armLeft.rotation.set(0.15 + bob * 0.9 + this.air * 0.5, 0, -0.1 - this.air * 0.7);
    }
  }
}
