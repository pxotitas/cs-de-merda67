import { describe, expect, it } from 'vitest';
import { ShuffleBag } from '../src/audio/shuffleBag';
import { cleanBindings, defaultBindings, rebind } from '../src/input/bindings';
import { nightAt } from '../src/render/daylight';

describe('teclas', () => {
  it('a tecla nova sai de quem a usava', () => {
    const next = rebind(defaultBindings(), 'reload', 'KeyC')!;
    expect(next.reload).toEqual(['KeyC', 'KeyR']);
    expect(next.crouch).toEqual([]);
  });

  it('não deixa usar tecla do navegador nem lixo salvo', () => {
    expect(rebind(defaultBindings(), 'jump', 'Escape')).toBeNull();
    expect(cleanBindings({ jump: ['Escape'], fire: 3, crouch: ['KeyV'] })).toEqual({ ...defaultBindings(), crouch: ['KeyV'] });
  });
});

it('sons de sequência não repetem até todos tocarem', () => {
  const bag = new ShuffleBag([1, 2, 3, 4, 5]);
  for (let round = 0; round < 20; round++) {
    bag.restart();
    expect(new Set([1, 2, 3, 4, 5].map(() => bag.next())).size).toBe(5);
  }
});

it('cinco minutos de dia e cinco de noite', () => {
  const at = (minutes: number) => nightAt(minutes * 60_000);
  expect([at(0), at(4), at(5), at(9), at(10)]).toEqual([0, 0, 1, 1, 0]);
});
