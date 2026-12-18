import { expect, it } from 'vitest';
import { canSee } from '../src/sight';
import { box } from '../src/pieces/geometry';
import { splitColliders } from '../src/sim/world';

const eye = { x: 0, y: 1.62, z: 0 };
const ahead = { x: 0, y: 0, z: -1 };
const enemy = (x: number, z: number) => ({ x, y: 0, z, crouched: false });

it('a câmera de fora não mostra quem está atrás da parede', () => {
  const world = splitColliders([box(4, 3, 0.5, 0, 0, -3)]);
  expect(canSee(world, eye, ahead, enemy(0, -8))).toBe(false);
  expect(canSee(world, eye, ahead, enemy(6.5, -8))).toBe(true);
});

it('meio corpo pra fora da quina já aparece', () => {
  const world = splitColliders([box(4, 3, 0.5, -2.1, 0, -3)]);
  expect(canSee(world, eye, ahead, enemy(0, -8))).toBe(true);
});

it('a câmera de frente não serve de retrovisor', () => {
  expect(canSee(splitColliders([]), eye, ahead, enemy(0, 8))).toBe(false);
});
