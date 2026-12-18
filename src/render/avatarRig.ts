import { Matrix4, Object3D } from 'three';
import type { RemoteView } from '../net/interpolation';
import { PLAYER, RUN_SPEED } from '../sim/config';
import { BODY, BONES, type Bone } from './avatarModel';

const LEG = BODY.thigh + BODY.shin;
const CROUCH_DROP = PLAYER.height - PLAYER.crouchHeight;
/** Passos por metro andado. */
const STRIDE = 3.1;

/** Esqueleto de um boneco: recebe o que o jogador está fazendo e devolve as matrizes dos ossos. */
export class AvatarRig {
  readonly matrices: Matrix4[];
  private readonly root = new Object3D();
  private readonly joints = Object.fromEntries(BONES.map((name) => [name, new Object3D()])) as Record<Bone, Object3D>;
  private phase = 0;
  private run = 0;
  private crouch = 0;
  private air = 0;
  private lean = 0;

  constructor() {
    const { torso, head, armLeft, armRight, thighLeft, thighRight, shinLeft, shinRight } = this.joints;
    this.matrices = BONES.map((name) => this.joints[name].matrixWorld);
    this.root.add(torso, thighLeft, thighRight);
    torso.add(head, armLeft, armRight);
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

  /** forward: quanto do movimento é pra frente (1) ou pra trás (-1). */
  update({ speed, grounded, crouched, pitch }: RemoteView, forward: number, dt: number): void {
    const ease = (rate: number) => 1 - Math.exp(-rate * dt);
    const pace = Math.min(1.2, speed / RUN_SPEED);
    this.run += ((grounded ? pace : 0) - this.run) * ease(12);
    this.crouch += (Number(crouched) - this.crouch) * ease(16);
    this.air += (Number(!grounded) - this.air) * ease(12);
    this.lean += ((grounded ? pace * forward : 0) - this.lean) * ease(8);
    this.phase += speed * dt * STRIDE * (forward < -0.3 ? -1 : 1);

    const { torso, head, armLeft, armRight, thighLeft, thighRight, shinLeft, shinRight } = this.joints;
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
    const arm = (joint: Object3D, side: number) => {
      joint.rotation.set(0.12 - swing * side * run * 0.75 + crouch * 0.5 + air * 0.5, 0, side * (0.1 + air * 0.55));
    };
    arm(armLeft, -1);
    arm(armRight, 1);
    this.root.updateMatrixWorld(true);
  }
}
