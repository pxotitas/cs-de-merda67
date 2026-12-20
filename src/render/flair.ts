import { Object3D } from 'three';
import { FLAIR_BONES, type BodyBone, type FlairBone, type Mounts } from './bones';

const BLINK = { time: 0.13, least: 1.6, spread: 3.8, twice: 0.2 };
const TWITCH = { time: 0.28, least: 2.5, spread: 5, turn: 0.5 };
/** Mola de orelha, antena e pompom: puxa, freia, e quanto cada movimento do corpo joga ela. */
const SPRING = { pull: 120, drag: 7, climb: 2.2, push: 1.1, most: 0.9 };
const FAN = { idle: 2.5, perSpeed: 4.2, air: 16 };

export interface FlairMotion {
  /** Metros por segundo, pra frente e pra cima. */
  speed: number;
  climb: number;
  /** Balanço do passo, de -1 a 1. */
  sway: number;
  running: number;
  dead: boolean;
}

/** O que mexe sozinho em cada fantasia: piscada, orelha, rabo, hélice, fogo, antena e asa. */
export class Flair {
  readonly joints = Object.fromEntries(FLAIR_BONES.map((name) => [name, new Object3D()])) as Record<FlairBone, Object3D>;
  private time = Math.random() * 20;
  private blinkAt = 1 + Math.random() * 3;
  private twitchAt = 2 + Math.random() * 4;
  private twitching: 'earLeft' | 'earRight' = 'earLeft';
  private fan = 0;
  private bend = 0;
  private bendSpeed = 0;
  private lean = 0;
  private leanSpeed = 0;
  private lastSpeed = 0;
  private lastClimb = 0;

  constructor() {
    for (const joint of Object.values(this.joints)) joint.rotation.order = 'YXZ';
  }

  /** Encaixa os enfeites deste bicho nos ossos do corpo. */
  mount(mounts: Mounts, body: Record<BodyBone, Object3D>): void {
    for (const name of FLAIR_BONES) {
      const mount = mounts[name];
      const joint = this.joints[name];
      body[mount?.parent ?? 'torso'].add(joint);
      if (mount) joint.position.set(...mount.at);
    }
  }

  update({ speed, climb, sway, running, dead }: FlairMotion, dt: number): void {
    this.time += dt;
    this.shake(speed, climb, sway * running, dt);
    this.blink(dead);
    this.ears(dead);
    const { time, bend, lean } = this;
    const { tail, spin, sway: springy, dangle, flame, ember, blinker, wingLeft, wingRight } = this.joints;

    tail.rotation.set(-0.15 - bend * 0.7, Math.sin(time * (5 + running * 6)) * (0.22 + running * 0.3), 0);
    this.fan += dt * (dead ? 0.6 : FAN.idle + speed * FAN.perSpeed + Math.abs(climb) * FAN.air * 0.2);
    spin.rotation.y = this.fan;
    springy.rotation.set(bend + Math.sin(time * 1.9) * 0.05, 0, lean + Math.sin(time * 1.3) * 0.06);
    dangle.rotation.set(-bend * 0.7 + Math.sin(time * 1.6) * 0.03, 0, lean * 0.8);

    // Fogo: duas línguas fora de ritmo, que deitam com o vento da corrida.
    const wind = Math.min(0.7, speed * 0.07);
    const lick = Math.sin(time * 13) * 0.12 + Math.sin(time * 21.7) * 0.08 + Math.sin(time * 5.1) * 0.1;
    flame.scale.set(1 - lick * 0.5, 1 + lick, 1 - lick * 0.5);
    flame.rotation.set(wind + Math.sin(time * 9.3) * 0.1, time * 1.7, Math.sin(time * 7.1) * 0.13);
    ember.scale.set(1 + lick * 0.6, 0.95 - lick * 1.3, 1 + lick * 0.6);
    ember.rotation.set(wind * 0.8 + Math.sin(time * 11.9 + 1) * 0.14, -time * 2.3, Math.sin(time * 8.7 + 2) * 0.15);

    const glow = Math.sin(time * 3.4) > 0 ? 1 : 0.55;
    blinker.scale.setScalar(glow);
    const flap = Math.sin(time * (2.2 + Math.min(1, Math.abs(climb)) * 11)) * (0.16 + Math.min(0.5, Math.abs(climb) * 0.1)) - running * 0.2;
    wingLeft.rotation.y = -flap;
    wingRight.rotation.y = flap;
  }

  /** Cada arranco, freada e queda joga os enfeites pro lado contrário, e a mola traz de volta. */
  private shake(speed: number, climb: number, step: number, dt: number): void {
    const push = Math.max(-6, Math.min(6, speed - this.lastSpeed)) * SPRING.push + Math.max(-9, Math.min(9, climb - this.lastClimb)) * SPRING.climb * 0.5;
    this.lastSpeed = speed;
    this.lastClimb = climb;
    this.bendSpeed += push;
    const target = Math.min(0.45, speed * 0.045) - Math.max(-0.5, Math.min(0.5, climb * 0.07));
    for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 120) {
      const tick = Math.min(left, 1 / 120);
      this.bendSpeed += ((target - this.bend) * SPRING.pull - this.bendSpeed * SPRING.drag) * tick;
      this.leanSpeed += ((step * 0.3 - this.lean) * SPRING.pull - this.leanSpeed * SPRING.drag) * tick;
      this.bend += this.bendSpeed * tick;
      this.lean += this.leanSpeed * tick;
    }
    this.bend = Math.max(-SPRING.most, Math.min(SPRING.most, this.bend));
  }

  private blink(dead: boolean): void {
    const since = this.time - this.blinkAt;
    if (since > BLINK.time) this.blinkAt = this.time + (Math.random() < BLINK.twice ? 0.12 : BLINK.least + Math.random() * BLINK.spread);
    const shut = dead ? 1 : since > 0 && since <= BLINK.time ? Math.sin((since / BLINK.time) * Math.PI) ** 0.5 : 0;
    this.joints.lids.scale.y = Math.max(0.001, shut);
  }

  private ears(dead: boolean): void {
    const since = this.time - this.twitchAt;
    if (since > TWITCH.time) {
      this.twitchAt = this.time + TWITCH.least + Math.random() * TWITCH.spread;
      this.twitching = Math.random() < 0.5 ? 'earLeft' : 'earRight';
    }
    const twitch = !dead && since > 0 ? Math.sin((since / TWITCH.time) * Math.PI * 2) * TWITCH.turn * (1 - since / TWITCH.time) : 0;
    for (const [name, side] of [['earLeft', -1], ['earRight', 1]] as const) {
      const flop = this.bend * 0.75 + Math.sin(this.time * 1.4 + side) * 0.035;
      this.joints[name].rotation.set(this.bend * 0.3, 0, side * (flop + (name === this.twitching ? twitch : 0)));
    }
  }
}
