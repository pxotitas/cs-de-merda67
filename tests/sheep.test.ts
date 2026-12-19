import { describe, expect, it } from 'vitest';
import { BONES } from '../src/render/bones';
import { BODY, characterGeometry } from '../src/render/characterModel';
import { FLOCK_LOOKS } from '../src/render/characterLooks';
import { KNEE } from '../src/render/sheep';
import { CHARACTERS } from '../src/sim/characters';
import { PLAYER } from '../src/sim/config';

const MOST_TRIANGLES = 1200;

it('todo bicho da lista tem modelo, na mesma ordem', () => {
  expect(Object.keys(FLOCK_LOOKS)).toEqual([...CHARACTERS]);
});

describe.each(CHARACTERS)('%s', (name) => {
  const props = FLOCK_LOOKS[name]();
  const heights = (bone: string) =>
    props.filter((prop) => prop.bone === bone).flatMap(({ geometry: { attributes: { position } } }) => Array.from({ length: position.count }, (_, i) => position.getY(i)));

  it('cabe no limite de triângulos', () => {
    const geometry = characterGeometry(CHARACTERS.indexOf(name), 'blue');
    expect(geometry.attributes.position.count / 3).toBeLessThanOrEqual(MOST_TRIANGLES);
  });

  it('tem todos os ossos, pra andar e mirar', () => {
    expect(new Set(props.map(({ bone }) => bone))).toEqual(new Set(BONES));
  });

  it('pisa no chão e cobre a altura do lugar de acertar', () => {
    for (const shin of ['shinLeft', 'shinRight']) expect(BODY.hip - KNEE + Math.min(...heights(shin))).toBeCloseTo(0, 2);
    expect(BODY.hip + BODY.neck + Math.max(...heights('head'))).toBeGreaterThan(PLAYER.height - 0.1);
  });

  it('mostra a cor do time no tronco e nos dois braços', () => {
    const bones = new Set(props.filter(({ team }) => team).map(({ bone }) => bone));
    for (const bone of ['torso', 'armLeft', 'armRight'] as const) expect(bones).toContain(bone);
  });
});
