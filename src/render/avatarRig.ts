import { Matrix4, Object3D, Quaternion, Vector3 } from 'three';
import type { RemoteView } from '../net/interpolation';
import { PLAYER, RUN_SPEED } from '../sim/config';
import { WEAPONS, type WeaponKind } from '../sim/weapons';
import { BODY_BONES, BONES, type BodyBone, type Bone, type Mounts } from './bones';
import { CORE, deathPose, type Death, type DeathPose } from './deathPose';
import { BODY, ELBOW } from './body';
import { Flair } from './flair';
import { Gait, THIGH, type Steps } from './gait';
import { bendArm } from './limbs';
import { modelOf, pairOffset } from './weaponMesh';

/** Cotovelo de quem já era. */
const LIMP = 0.45;
const RIGHT = new Vector3(1, 0, 0);
const UP = new Vector3(0, 1, 0);
/** Levou o tiro de frente, sem mais nenhuma notícia. */
const PLAIN_DEATH = { style: 'joelhos' } as const;
/** A arma fica maior que o real, pra combinar com mãos desse tamanho. */
const GUN_SCALE = 1.3;
type Place = readonly [x: number, y: number, z: number];
/** Onde a mão direita segura, a partir do quadril. */
const HOLD: Record<WeaponKind, Place> = {
  pistola: [0.07, 0.52, -0.52],
  submetralhadora: [0.15, 0.42, -0.42],
  fuzil: [0.16, 0.43, -0.4],
  escopeta: [0.16, 0.42, -0.4],
  sniper: [0.16, 0.45, -0.4],
  lançador: [0.2, 0.48, -0.36],
  arco: [0.02, 0.5, -0.34],
  faca: [0.33, 0.32, -0.38],
  granada: [0.3, 0.42, -0.38],
  bugiganga: [0.22, 0.34, -0.42],
  cenário: [0, 0, 0],
};
/** Arma comprida encosta no ombro: o tronco vira de lado e a cabeça desce pra alça. */
const SHOULDERED = new Set<WeaponKind>(['submetralhadora', 'fuzil', 'escopeta', 'sniper', 'lançador']);
const BLADED = { turn: -0.34, nod: 0.07, cheek: 0.1 };
/** Correndo a toda a arma desce atravessada no peito, e parado ela respira. */
const CARRY = { from: 1.06, to: 1.25, drop: 0.12, back: 0.06, pitch: -0.5, yaw: 0.65 };
const BREATH = { pace: 1.7, lift: 0.006 };
/** Recarga, em segundos: a arma inclina e a mão de apoio vai ao cinto buscar o pente. */
const RELOAD = { cycle: 1.15, roll: 0.45, nose: 0.32, belt: [-0.16, 0.06, -0.14] as Place };
/** Lâmina inclinada pra cima, e quanto o golpe desce e avança. */
const BLADE_TILT = 0.5;
const SLASH = { turn: 1.5, reach: 0.22 };
const CROUCH_HIP = BODY.hip - (PLAYER.height - PLAYER.crouchHeight) * 0.84;
/** Pra que lado cai o cotovelo: pra baixo e pra fora. */
const ELBOW_OUT = { gun: 0.55, free: 0.25 };
/** De lado, o quadril acompanha as pernas até aqui, e o tronco continua na mira. */
const HIP_TURN = 0.95;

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
const mix = (a: number, b: number, n: number) => a + (b - a) * n;

/** Esqueleto de um boneco: recebe o que o jogador está fazendo e devolve as matrizes dos ossos. */
export class AvatarRig {
  readonly matrices: Matrix4[];
  /** Arma na mão, no mesmo espaço do corpo. */
  readonly weapon = new Object3D();
  /** A segunda arma de um par. */
  readonly offWeapon = new Object3D();
  private readonly root = new Object3D();
  /** Gira as pernas pro lado do assento ou do passo enquanto o tronco segue a mira. */
  private readonly hips = new Object3D();
  private readonly joints = Object.fromEntries(BODY_BONES.map((name) => [name, new Object3D()])) as Record<BodyBone, Object3D>;
  private readonly flair = new Flair();
  private readonly gait = new Gait();
  private crouch = 0;
  private sit = 0;
  private idle = 0;
  private lean = 0;
  private bank = 0;
  private turn = 0;
  private carry = 0;
  private loading = 0;
  private loadedFor = 0;
  private bladed = 0;
  private lastY: number | null = null;
  /** Segundos desde que morreu, ou -1 vivo. */
  private dying = -1;
  private death: Death | null = null;
  private wasDead = false;
  private kick = 0;
  private leftKick = 0;
  private leftTurn = false;
  private held = -1;

  /** mounts: onde encaixam os enfeites que mexem neste bicho. */
  constructor(mounts: Mounts = {}) {
    const { torso, head, armLeft, armRight, foreLeft, foreRight, legLeft, legRight, shinLeft, shinRight } = this.joints;
    const all: Record<Bone, Object3D> = { ...this.joints, ...this.flair.joints };
    this.matrices = BONES.map((name) => all[name].matrixWorld);
    this.root.add(torso, this.hips);
    this.hips.add(legLeft, legRight);
    legLeft.add(shinLeft);
    legRight.add(shinRight);
    shinLeft.position.y = shinRight.position.y = -THIGH;
    armLeft.add(foreLeft);
    armRight.add(foreRight);
    foreLeft.position.y = foreRight.position.y = -ELBOW;
    torso.add(head, armLeft, armRight, this.weapon, this.offWeapon);
    head.position.y = BODY.neck;
    armLeft.position.set(-BODY.shoulderWidth, BODY.shoulder, 0);
    armRight.position.set(BODY.shoulderWidth, BODY.shoulder, 0);
    legLeft.position.x = -BODY.hipWidth;
    legRight.position.x = BODY.hipWidth;
    this.weapon.scale.setScalar(GUN_SCALE);
    this.offWeapon.scale.setScalar(GUN_SCALE);
    for (const joint of Object.values(this.joints)) joint.rotation.order = 'YXZ';
    this.wear(mounts);
  }

  wear(mounts: Mounts): void {
    this.flair.mount(mounts, this.joints);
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

  /**
   * forward e aside: pra que lado anda, a partir de onde olha (1 é pra frente, e 1 é pra direita).
   * seat: pra onde o assento está virado, ou null em pé.
   */
  update(view: RemoteView, forward: number, dt: number, seat: number | null = null, hands: Hands = 'gun', aside = 0): void {
    const { speed, y, grounded, crouched, yaw, pitch, dead, weapon } = view;
    const ease = (rate: number) => 1 - Math.exp(-rate * dt);
    const pace = Math.min(1.35, speed / RUN_SPEED);
    const seated = seat !== null && !dead;
    this.crouch += (Number(crouched && !seated) - this.crouch) * ease(16);
    this.sit += (Number(seated) - this.sit) * ease(10);
    this.idle += dt;
    this.dying = dead ? Math.max(0, this.dying) + dt : -1;
    if (!dead && this.death && this.dying < 0 && this.wasDead) this.death = null;
    this.wasDead = dead;
    this.kick *= Math.exp(-14 * dt);
    this.leftKick *= Math.exp(-14 * dt);
    if (weapon !== this.held) {
      this.held = weapon;
      this.leftTurn = false;
    }
    const climb = this.lastY === null || dt <= 0 ? 0 : (y - this.lastY) / dt;
    this.lastY = y;

    // Andando de lado ou na diagonal, o quadril vira pro rumo do passo. De ré, vira pro lado contrário.
    const reverse = forward < -0.3;
    const heading = speed > 0.4 && !seated ? Math.atan2(-aside, Math.abs(forward)) * (reverse ? -1 : 1) : 0;
    this.turn += (Math.max(-HIP_TURN, Math.min(HIP_TURN, heading)) - this.turn) * ease(11);
    this.hips.rotation.y = seated ? seat - yaw : this.sit < 0.05 ? this.turn : this.hips.rotation.y;
    this.lean += ((grounded ? pace * forward : pace * forward * 0.6) - this.lean) * ease(8);
    this.bank += (pace * aside - this.bank) * ease(8);

    const { torso, head } = this.joints;
    const { crouch, sit } = this;
    const hip = mix(BODY.hip, CROUCH_HIP, Math.min(1, crouch + sit));
    const steps = this.gait.update({ speed: seated ? 0 : speed, y, grounded: grounded || seated, way: reverse ? -1 : 1, hip, crouch }, dt);
    const run = Math.min(1, this.gait.running);
    const height = hip + steps.bob * (1 - sit);
    this.placeLegs(steps, height);

    const { kind } = WEAPONS[weapon];
    const armed = hands === 'gun' || hands === 'window';
    const sprinting = grounded && !crouched && armed ? Math.max(0, Math.min(1, (pace - CARRY.from) / (CARRY.to - CARRY.from))) : 0;
    this.carry += (sprinting * (1 - Math.min(1, this.kick * 3)) - this.carry) * ease(10);
    this.bladed += (Number(armed && SHOULDERED.has(kind)) * (1 - this.carry) - this.bladed) * ease(10);
    this.loadedFor = view.reloading ? this.loadedFor + dt : 0;
    this.loading += (Number(view.reloading) - this.loading) * ease(12);

    const hop = steps.air * steps.chain;
    const bend = this.lean * 0.16 + crouch * 0.24 - sit * SIT.recline + this.carry * 0.1 + steps.air * (0.05 + hop * 0.16 - Math.min(0, steps.rise) * 0.05);
    const twist = this.bladed * BLADED.turn * (1 - sit) + steps.sway * run * 0.1 + this.turn * 0.18;
    const roll = -this.bank * 0.1 + Math.cos(Math.asin(steps.sway)) * run * 0.02;
    torso.position.set(steps.sway * run * 0.012, height, 0);
    torso.rotation.set(-bend + pitch * 0.12, twist, roll);
    // A cabeça desfaz o giro do tronco: continua olhando pra mira.
    head.rotation.set(pitch * 0.7 + bend * 0.9 - this.bladed * BLADED.nod, -twist, -roll - this.bladed * BLADED.cheek);
    if (hands === 'wheel' || hands === 'lap') this.rest(hands === 'wheel' ? WHEEL : LAP);
    else this.aim(weapon, pitch, bend, twist, steps, run);
    if (hands === 'window' && seat !== null && !modelOf(weapon).support) this.holdRail(seat - yaw);
    this.flair.update({ speed: speed * Math.max(0.3, Math.abs(forward)), climb: grounded ? 0 : climb, sway: steps.sway, running: run, dead }, dt);
    this.root.quaternion.identity();
    this.root.position.set(0, 0, 0);
    if (dead) this.collapse(yaw);
    this.root.updateMatrixWorld(true);
  }

  private placeLegs(steps: Steps, height: number): void {
    const { legLeft, legRight, shinLeft, shinRight } = this.joints;
    const { sit } = this;
    for (const [leg, shin, pose, side] of [[legLeft, shinLeft, steps.left, -1], [legRight, shinRight, steps.right, 1]] as const) {
      leg.position.y = height;
      leg.rotation.set(mix(pose.thigh, SIT.thigh, sit), mix(pose.turn, -side * SIT.splay, sit), 0);
      shin.rotation.x = mix(pose.shin, SIT.shin + Math.sin(this.idle * SIT.pace + side) * SIT.swing, sit);
    }
  }

  private reach(side: -1 | 1, target: Vector3, out: number): void {
    const { armLeft, armRight, foreLeft, foreRight } = this.joints;
    const [upper, fore] = side < 0 ? [armLeft, foreLeft] : [armRight, foreRight];
    bendArm(upper, fore, ELBOW, BODY.arm - ELBOW, target, new Vector3(side * out, -1, 0.35));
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
    const { torso, head, armLeft, armRight, foreLeft, foreRight, legLeft, legRight, shinLeft, shinRight } = this.joints;
    this.hips.rotation.y = 0;
    torso.position.set(0, BODY.hip - sink, 0);
    torso.rotation.set(-bend, 0, 0);
    head.rotation.set(nod, 0, nod * 0.3);
    [armLeft, armRight].forEach((arm, i) => {
      arm.scale.y = 1;
      arm.rotation.set(arms[i][0], 0, arms[i][1]);
    });
    for (const fore of [foreLeft, foreRight]) fore.rotation.set(LIMP, 0, 0);
    [legLeft, legRight].forEach((leg, i) => {
      leg.position.y = BODY.hip - sink;
      leg.rotation.set(thighs[i], 0, 0);
    });
    [shinLeft, shinRight].forEach((shin, i) => (shin.rotation.x = shins[i]));
  }

  /** inward: pra que lado fica o carro, a partir de onde a pessoa olha. */
  private holdRail(inward: number): void {
    this.reach(-1, new Vector3(-Math.sin(inward) * RAIL.inward, RAIL.up, -Math.cos(inward) * RAIL.inward), 1);
  }

  private rest([x, y, z]: Place): void {
    this.reach(-1, new Vector3(-x, y, z), ELBOW_OUT.gun);
    this.reach(1, new Vector3(x, y, z), ELBOW_OUT.gun);
  }

  /** Aponta a arma pra mira e leva as mãos até ela. */
  private aim(weapon: number, pitch: number, bend: number, twist: number, { sway, air, rise }: Steps, run: number): void {
    const { support } = modelOf(weapon);
    const shoulder = new Vector3(0, BODY.shoulder, 0);
    const { kind } = WEAPONS[weapon];
    const blade = kind === 'faca';
    const { carry, loading } = this;
    const tilt = pitch * 0.88 + bend;
    // A volta do pente: 0 com a mão na arma, 1 com ela no cinto.
    const fetch = loading * Math.sin(Math.min(1, (this.loadedFor % RELOAD.cycle) / (RELOAD.cycle * 0.8)) * Math.PI) ** 0.8;
    const breath = Math.sin(this.idle * BREATH.pace) * BREATH.lift * (1 - run);
    const hold = (joint: Object3D, kick: number, offset: number) => {
      const grip = new Vector3(...HOLD[kind]).sub(shoulder);
      grip.x += offset * GUN_SCALE + sway * run * 0.018 - carry * 0.05;
      grip.y += breath + Math.abs(sway) * run * 0.016 - carry * CARRY.drop - loading * 0.03 + air * rise * -0.03;
      grip.z += kick * (blade ? -SLASH.reach : 0.085) + carry * CARRY.back;
      grip.applyAxisAngle(RIGHT, tilt * (1 - carry * 0.6)).applyAxisAngle(UP, -twist).add(shoulder);
      joint.position.copy(grip);
      joint.rotation.set(
        tilt * (1 - carry * 0.6) + (blade ? BLADE_TILT - kick * SLASH.turn : kick * 0.16) + carry * (blade ? 0.3 : CARRY.pitch) + loading * RELOAD.nose * (blade ? 0 : 1),
        -twist + carry * (support ? CARRY.yaw : 0.1),
        loading * RELOAD.roll + sway * run * 0.03,
      );
      return grip;
    };
    const grip = hold(this.weapon, this.kick, 0);
    const onGun = (joint: Object3D, at: Vector3, x: number, y: number, z: number) => new Vector3(x, y, z).applyEuler(joint.rotation).add(at);

    this.reach(1, onGun(this.weapon, grip, 0.02, -0.05, 0.02), ELBOW_OUT.gun);
    const offset = pairOffset(weapon);
    if (offset !== null) {
      const other = hold(this.offWeapon, this.leftKick, offset);
      this.reach(-1, onGun(this.offWeapon, other, -0.02, -0.05, 0.02), ELBOW_OUT.gun);
    } else if (support) {
      const [x, y, z] = support;
      const hand = onGun(this.weapon, grip, x * GUN_SCALE - 0.04, y * GUN_SCALE - 0.05, z * GUN_SCALE);
      this.reach(-1, hand.lerp(new Vector3(...RELOAD.belt), blade ? 0 : fetch), ELBOW_OUT.gun);
    } else this.swingFree(sway * run, air, rise, carry);
  }

  /** Braço sem nada na mão: balança contra a perna, e no ar abre pra equilibrar. */
  private swingFree(swing: number, air: number, rise: number, carry: number): void {
    const x = -BODY.shoulderWidth - 0.1 - air * 0.22;
    const y = BODY.shoulder - 0.5 + Math.abs(swing) * 0.1 + air * (0.2 - rise * 0.12) + carry * 0.12;
    const z = -0.1 + swing * 0.3 - carry * 0.1;
    this.reach(-1, new Vector3(x, y, z), ELBOW_OUT.free);
  }
}
