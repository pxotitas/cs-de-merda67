import { expect, it } from 'vitest';
import { rampas } from '../src/map/rampas';
import { createWorld } from '../src/map/world';
import { TICK } from '../src/sim/config';
import { createPlayer, stepPlayer } from '../src/sim/player';

/** Solta gente de vários pontos e mede o quanto a posição anda além do que a velocidade explica. */
it('surfar nunca dá salto de posição', () => {
  const world = createWorld(rampas);
  let worst = { jump: 0, at: '' };
  for (let run = 0; run < 400; run++) {
    const side = run % 2 ? 1 : -1;
    const p = { ...createPlayer(side * (0.2 + (run % 13) * 0.25), 22, 78), vz: -4 - (run % 7) };
    for (let i = 0; i < 400 && p.y > 0.5; i++) {
      const before = { ...p };
      const right = -side * (Math.sin(i / 50 + run) > -0.6 ? 1 : -1);
      const yaw = Math.sin(i / 37 + run) * 0.35;
      stepPlayer(p, { forward: 0, right, yaw, jump: false, crouch: false, walk: false, sprint: false }, world, TICK);
      const off = (axis: 'x' | 'y' | 'z') => p[axis] - before[axis] - ((before[`v${axis}`] + p[`v${axis}`]) / 2) * TICK;
      const jump = Math.hypot(off('x'), off('y'), off('z'));
      if (jump > worst.jump) worst = { jump, at: `${run}/${i}: ${before.x} ${before.y} ${before.z} -> ${p.x} ${p.y} ${p.z}` };
    }
  }
  expect(worst.jump, worst.at).toBeLessThan(0.25);
});
