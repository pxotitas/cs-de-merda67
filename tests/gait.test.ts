import { Object3D, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { Flair } from '../src/render/flair';
import { Gait, SHIN, THIGH, type Leg, type Motion } from '../src/render/gait';
import { bendArm, bendLeg } from '../src/render/limbs';

/** Onde a sola fica, a partir do quadril. */
const footOf = ({ thigh, shin }: Pick<Leg, 'thigh' | 'shin'>) => ({
  forward: Math.sin(thigh) * THIGH + Math.sin(thigh + shin) * SHIN,
  down: Math.cos(thigh) * THIGH + Math.cos(thigh + shin) * SHIN,
});
const still: Motion = { speed: 0, y: 0, grounded: true, way: 1, hip: 0.667, crouch: 0 };

it('a perna leva o pé onde pediram, com o joelho pra frente', () => {
  for (const [forward, down] of [[0, 0.6], [0.3, 0.5], [-0.25, 0.55], [0.1, 0.25]]) {
    const leg = bendLeg(THIGH, SHIN, forward, down);
    expect(footOf(leg).forward).toBeCloseTo(forward, 4);
    expect(footOf(leg).down).toBeCloseTo(down, 4);
    expect(leg.shin).toBeLessThanOrEqual(0);
  }
});

it('o braço leva a mão até a arma, e estica se ela está longe', () => {
  const [upper, fore, hand] = [new Object3D(), new Object3D(), new Object3D()];
  upper.add(fore);
  fore.add(hand);
  fore.position.y = -0.33;
  hand.position.y = -0.337;
  for (const target of [new Vector3(0.2, -0.1, -0.4), new Vector3(0, -0.6, 0.1), new Vector3(-0.3, 0.2, -0.3)]) {
    bendArm(upper, fore, 0.33, 0.337, target, new Vector3(0.5, -1, 0.3));
    upper.updateMatrixWorld(true);
    expect(hand.getWorldPosition(new Vector3()).distanceTo(target)).toBeLessThan(0.01);
  }
});

describe('andar', () => {
  const walk = (motion: Partial<Motion>, seconds: number, each: (steps: ReturnType<Gait['update']>, t: number) => void = () => {}) => {
    const gait = new Gait();
    for (let t = 0; t < seconds; t += 1 / 60) each(gait.update({ ...still, ...motion }, 1 / 60), t);
    return gait;
  };

  it('o pé de apoio não passa do chão nem escorrega', () => {
    let before: number | null = null;
    const slips: number[] = [];
    walk({ speed: 4.5 }, 4, (steps, t) => {
      const foot = footOf(steps.left);
      const sole = 0.667 + steps.bob - foot.down;
      expect(sole).toBeGreaterThan(-0.01);
      if (t > 2 && sole < 0.05 && before !== null) slips.push((before - foot.forward) * 60);
      before = sole < 0.05 ? foot.forward : null;
    });
    expect(slips.length).toBeGreaterThan(10);
    expect(Math.max(...slips)).toBeLessThan(6);
  });

  it('cada pulo emendado troca a perna da frente', () => {
    const gait = new Gait();
    const fronts: number[] = [];
    for (let hop = 0; hop < 4; hop++) {
      for (let i = 0; i < 30; i++) {
        const t = i / 30;
        const steps = gait.update({ ...still, speed: 5, grounded: false, y: 4 * t * (1 - t) }, 1 / 60);
        if (i === 12) fronts.push(Math.sign(footOf(steps.left).forward - footOf(steps.right).forward));
      }
      for (let i = 0; i < 4; i++) gait.update({ ...still, speed: 5 }, 1 / 60);
    }
    expect(fronts[1]).toBe(-fronts[0]);
    expect(fronts[2]).toBe(fronts[0]);
  });

  it('cair de alto dobra o joelho e volta', () => {
    const gait = new Gait();
    let y = 4;
    for (; y > 0; y -= 0.15) gait.update({ ...still, grounded: false, y }, 1 / 60);
    const bobs = Array.from({ length: 90 }, () => gait.update(still, 1 / 60).bob);
    expect(Math.min(...bobs)).toBeLessThan(-0.04);
    expect(Math.abs(bobs.at(-1)!)).toBeLessThan(0.02);
  });
});

it('os enfeites mexem sozinhos, piscam e nunca disparam', () => {
  const flair = new Flair();
  const lids: number[] = [];
  for (let i = 0; i < 1200; i++) {
    flair.update({ speed: i % 200 < 100 ? 6 : 0, climb: i % 70 < 30 ? 5 : -6, sway: 1, running: 1, dead: false }, 1 / 60);
    lids.push(flair.joints.lids.scale.y);
    expect(Math.abs(flair.joints.sway.rotation.x)).toBeLessThan(1.2);
  }
  expect(Math.max(...lids)).toBeGreaterThan(0.8);
  expect(lids.filter((lid) => lid < 0.1).length).toBeGreaterThan(900);
  expect(flair.joints.spin.rotation.y).toBeGreaterThan(50);
});
