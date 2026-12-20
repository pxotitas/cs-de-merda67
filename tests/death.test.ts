import { describe, expect, it } from 'vitest';
import { DEATH_STYLES, LANDS_AT, deathPose, styleFor } from '../src/render/deathPose';
import { weaponIndex } from '../src/sim/weapons';

describe('morte', () => {
  it.each(DEATH_STYLES)('%s: começa em pé, termina deitado, não afunda e para quieto', (style) => {
    const start = deathPose(style, 0);
    expect(Math.abs(start.tilt)).toBeLessThan(0.05);
    expect(start.core).toBeCloseTo(0.8);
    for (let t = 0; t < 4; t += 1 / 60) expect(deathPose(style, t).core, `${t}`).toBeGreaterThan(0.15);
    const [late, later] = [deathPose(style, 4), deathPose(style, 5)];
    expect(Math.sin(late.tilt)).toBeGreaterThan(0.95);
    expect(late.core).toBeLessThan(0.3);
    expect(later.tilt).toBeCloseTo(late.tilt, 2);
    expect(LANDS_AT[style]).toBeLessThan(1.3);
  });

  it('a pose não pula de um quadro pro outro', () => {
    for (const style of DEATH_STYLES) for (let t = 0; t < 3; t += 1 / 60) {
      const [a, b] = [deathPose(style, t), deathPose(style, t + 1 / 60)];
      expect(Math.abs(a.tilt - b.tilt), `${style} ${t}`).toBeLessThan(0.45);
      expect(Math.abs(a.core - b.core), `${style} ${t}`).toBeLessThan(0.2);
    }
  });

  it('carro e explosão jogam longe, e cabeça derruba duro', () => {
    expect(styleFor(weaponIndex('atropelo'), false, 0.1)).toBe('cambalhota');
    expect(styleFor(weaponIndex('rojao'), false, 0.1)).toBe('cambalhota');
    expect(styleFor(0, true, 0.1)).toBe('tábua');
  });
});
