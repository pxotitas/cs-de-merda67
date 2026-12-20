import { describe, expect, it } from 'vitest';
import { SHORT_SOUNDS } from '../src/audio/sounds';
import { biblioteca } from '../src/map/biblioteca';
import { neve } from '../src/map/neve';
import { surfaceAt, SURFACES } from '../src/map/surface';
import { vila } from '../src/map/vila';

describe('piso', () => {
  it('cada mapa tem o chão dele, e peça em cima muda', () => {
    expect(surfaceAt(neve, { x: 0, y: 0, z: 31 })).toBe('snow');
    expect(surfaceAt(vila, { x: 29, y: 0, z: 39.5 })).toBe('grass');
    expect(surfaceAt(biblioteca, { x: 0, y: 0, z: 5 })).toBe('carpet');
    const map = { ...vila, pieces: [{ kind: 'deck', at: [0, 0, 0], size: [4, 1, 4] } as const] };
    expect(surfaceAt(map, { x: 0, y: 1, z: 0 })).toBe('wood');
    expect(surfaceAt(map, { x: 0, y: 0, z: 0 })).toBe('grass');
  });

  it('todo piso tem os dois passos gravados', () => {
    for (const surface of SURFACES) for (const foot of [1, 2]) expect(SHORT_SOUNDS).toContain(`step_${surface}_${foot}`);
  });
});
