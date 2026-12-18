import { Matrix4, Object3D, Vector3 } from 'three';
import type { RemoteView } from '../net/interpolation';
import { PLAYER, RUN_SPEED } from '../sim/config';
import { WEAPONS, type WeaponKind } from '../sim/weapons';
import { BODY, BONES, type Bone } from './avatarModel';
import { modelOf } from './weaponMesh';

const LEG = BODY.thigh + BODY.shin;
const CROUCH_DROP = PLAYER.height - PLAYER.crouchHeight;
/** Passos por metro andado. */
const STRIDE = 3.1;
const ARM = 0.58;
const DOWN = new Vector3(0, -1, 0);
/** Onde a mão direita segura, a partir do quadril. */
const HOLD: Record<WeaponKind, readonly [number, number, number]> = {
  pistola: [0.05, 0.46, -0.5],
  submetralhadora: [0.1, 0.36, -0.34],
  fuzil: [0.11, 0.37, -0.33],
  escopeta: [0.11, 0.35, -0.33],
  sniper: [0.11, 0.38, -0.33],
  faca: [0.26, 0.2, -0.36],
};

/** Esqueleto de um boneco: recebe o que o jogador está fazendo e devolve as matrizes dos ossos. */
export class AvatarRig {
  readonly matrices: Matrix4[];
  /** Arma na mão, no mesmo espaço do corpo. */
  readonly weapon = new Object3D();
  private readonly root = new Object3D();
  private readonly joints = Object.fromEntries(BONES.map((name) => [name, new Object3D()])) as Record<Bone, Object3D>;
  private phase = 0;
  private run = 0;
  private crouch = 0;
  private air = 0;
  private lean = 0;
  private fall = 0;
  private kick = 0;

  constructor() {
    const { torso, head, armLeft, armRight, thighLeft, thighRight, shinLeft, shinRight } = this.joints;
    this.matrices = BONES.map((name) => this.joints[name].matrixWorld);
    this.root.add(torso, thighLeft, thighRight);
    torso.add(head, armLeft, armRight, this.weapon);
    head.position.y = BODY.neck;
    armLeft.position.set(-BODY.shoulderWidth, BODY.shoulder, 0);
    armRight.position.set(BODY.shoulderWidth, BODY.shoulder, 0);
    thighLeft.add(shinLeft);
    thighRight.add(shinRight);
    shinLeft.position.y = shinRight.position.y = -BODY.thigh;
    thighLeft.position.x = -BODY.hipWidth;
    thighRight.position.x = BODY.hipWidth;
    for (const joint of Object.values(this.joints)) joint.rotation.order = 'YXZ';
  }

  fire(): void {
    this.kick = 1;
  }

  /** forward: quanto do movimento é pra frente (1) ou pra trás (-1). */
  update({ speed, grounded, crouched, pitch, dead, weapon }: RemoteView, forward: number, dt: number): void {
    const ease = (rate: number) => 1 - Math.exp(-rate * dt);
    const pace = Math.min(1.2, speed / RUN_SPEED);
    this.run += ((grounded ? pace : 0) - this.run) * ease(12);
    this.crouch += (Number(crouched) - this.crouch) * ease(16);
    this.air += (Number(!grounded) - this.air) * ease(12);
    this.lean += ((grounded ? pace * forward : 0) - this.lean) * ease(8);
    this.fall = dead ? Math.min(1, this.fall + dt * 2.6) : 0;
    this.kick *= Math.exp(-14 * dt);
    this.phase += speed * dt * STRIDE * (forward < -0.3 ? -1 : 1);

    const { torso, head, thighLeft, thighRight, shinLeft, shinRight } = this.joints;
    const { run, crouch, air } = this;
    const swing = Math.sin(this.phase);

    // Dobrar coxa e canela pelo mesmo ângulo baixa o quadril sem tirar o pé do lugar.
    const squat = Math.acos(1 - (CROUCH_DROP * crouch) / LEG);
    const hip = LEG * Math.cos(squat) - Math.abs(swing) * run * 0.035;
    const stride = run * (0.75 - crouch * 0.3);
    const leg = (thigh: Object3D, shin: Object3D, side: number) => {
      const lift = Math.max(0, Math.cos(this.phase) * side) * run;
      const tuck = air * (side > 0 ? 0.75 : 0.25);
      thigh.position.y = hip;
      thigh.rotation.x = squat + swing * side * stride + lift * 0.35 + tuck;
      shin.rotation.x = -(squat * 2 + lift * 0.95 + run * 0.15 + tuck * 1.4);
    };
    leg(thighLeft, shinLeft, -1);
    leg(thighRight, shinRight, 1);

    const bend = this.lean * 0.14 + crouch * 0.18;
    torso.position.y = hip;
    torso.rotation.set(-bend + pitch * 0.15, swing * run * 0.1, 0);
    head.rotation.set(pitch * 0.75 + bend, -swing * run * 0.1, 0);
    this.aim(weapon, pitch, bend, swing * run);
    // Cai de costas em volta dos pés, acelerando como quem perdeu o equilíbrio.
    this.root.rotation.x = this.fall ** 2 * 1.5;
    this.root.position.y = this.fall * 0.12;
    this.root.updateMatrixWorld(true);
  }

  /** Aponta a arma pra mira e estica os braços até ela. */
  private aim(weapon: number, pitch: number, bend: number, bob: number): void {
    const { armLeft, armRight } = this.joints;
    const { support } = modelOf(weapon);
    const shoulder = new Vector3(0, BODY.shoulder, 0);
    const tilt = pitch * 0.85 + bend;
    const grip = new Vector3(...HOLD[WEAPONS[weapon].kind]).sub(shoulder);
    grip.z += this.kick * 0.06;
    grip.y += bob * 0.015;
    grip.applyAxisAngle(new Vector3(1, 0, 0), tilt).add(shoulder);
    this.weapon.position.copy(grip);
    this.weapon.rotation.set(tilt + this.kick * 0.12, 0, 0);

    const reach = (joint: Object3D, target: Vector3) => {
      const way = target.clone().sub(joint.position);
      joint.scale.y = way.length() / ARM;
      joint.quaternion.setFromUnitVectors(DOWN, way.normalize());
    };
    reach(armRight, grip.clone().add(new Vector3(0, -0.04, 0.03)));
    if (support) {
      reach(armLeft, new Vector3(...support).applyEuler(this.weapon.rotation).add(grip).add(new Vector3(0, -0.03, 0.02)));
    } else {
      armLeft.scale.y = 1;
      armLeft.rotation.set(0.3 + bob * 0.75 + this.air * 0.5, 0, -0.12 - this.air * 0.55);
    }
  }
}
