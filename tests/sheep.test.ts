import { describe, expect, it } from 'vitest';
import { BODY, characterGeometry } from '../src/render/characterModel';
import { purpleSheep } from '../src/render/sheep';
import { BONES } from '../src/render/bones';
import { CHARACTERS } from '../src/sim/characters';
import { PLAYER } from '../src/sim/config';

const MOST_TRIANGLES = 1200;

describe('ovelha roxa', () => {
  const props = purpleSheep();
  const reach = (bone: string, axis: 'getX' | 'getY', pick: (...values: number[]) => number) =>
    pick(...props.filter((prop) => prop.bone === bone).flatMap(({ geometry }) => Array.from({ length: geometry.attributes.position.count }, (_, i) => geometry.attributes.position[axis](i))));

  it('cabe no limite de triângulos', () => {
    const geometry = characterGeometry(CHARACTERS.indexOf('ovelha roxa'), 'blue');
    expect(geometry.attributes.position.count / 3).toBeLessThanOrEqual(MOST_TRIANGLES);
  });

  it('tem todos os ossos, pra andar e mirar', () => {
    expect(new Set(props.map(({ bone }) => bone))).toEqual(new Set(BONES));
  });

  it('pisa no chão e tem a altura do lugar de acertar', () => {
    for (const leg of ['legLeft', 'legRight']) expect(BODY.hip + reach(leg, 'getY', Math.min)).toBeCloseTo(0, 2);
    expect(BODY.hip + BODY.neck + reach('head', 'getY', Math.max)).toBeGreaterThan(PLAYER.height - 0.1);
    expect(BODY.hip + BODY.neck + reach('head', 'getY', Math.max)).toBeLessThan(PLAYER.height + 0.15);
  });

  it('mostra a cor do time no pescoço e nos dois braços', () => {
    expect(new Set(props.filter(({ team }) => team).map(({ bone }) => bone))).toEqual(new Set(['torso', 'armLeft', 'armRight']));
  });
});
