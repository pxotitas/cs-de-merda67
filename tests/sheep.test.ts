import { describe, expect, it } from 'vitest';
import { BODY_BONES } from '../src/render/bones';
import { BODY } from '../src/render/body';
import { characterGeometry } from '../src/render/characterModel';
import { FLOCK_LOOKS } from '../src/render/characterLooks';
import { THIGH as KNEE } from '../src/render/gait';
import { CHARACTERS } from '../src/sim/characters';
import { PLAYER } from '../src/sim/config';

/** Dez destes na tela somam menos que uma casa do mapa. */
const MOST_TRIANGLES = 1500;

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
    expect([...new Set(props.map(({ bone }) => bone))]).toEqual(expect.arrayContaining([...BODY_BONES]));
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
