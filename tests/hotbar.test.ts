import { expect, it } from 'vitest';
import { cleanOrder, DEFAULT_ORDER, swapPlaces } from '../src/input/hotbar';

it('trocar dois lugares da barra não perde nem repete arma', () => {
  const order = swapPlaces(DEFAULT_ORDER, 0, 3);
  expect(order).toEqual([3, 1, 2, 0, 4]);
  expect(cleanOrder(order)).toEqual(order);
});

it('ordem estragada volta pra padrão', () => {
  for (const bad of [null, 'x', [0, 1, 2], [0, 0, 1, 2, 3], [0, 1, 2, 3, 9]]) expect(cleanOrder(bad)).toEqual(DEFAULT_ORDER);
});
