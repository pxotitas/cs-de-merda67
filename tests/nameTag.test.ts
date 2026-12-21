import { describe, expect, it } from 'vitest';
import { ON_FOOT, KART } from '../src/sim/drive';
import { shouldShowNameTag } from '../src/render/nameTag';

describe('nomes dos jogadores', () => {
  const own = { id: 1, team: 'blue' as const };
  const enemy = { id: 2, dead: false, ride: ON_FOOT };

  it('esconde inimigos nos modos de tiro, mas mantém os aliados', () => {
    expect(shouldShowNameTag(enemy, 'red', own)).toBe(false);
    expect(shouldShowNameTag(enemy, 'blue', own)).toBe(true);
  });

  it('mantém os nomes dos adversários no kart', () => {
    expect(shouldShowNameTag({ ...enemy, ride: KART }, 'red', own)).toBe(true);
  });

  it('não mostra quem morreu nem o próprio nome', () => {
    expect(shouldShowNameTag({ ...enemy, dead: true }, 'blue', own)).toBe(false);
    expect(shouldShowNameTag({ ...enemy, id: own.id }, 'blue', own)).toBe(false);
  });
});
