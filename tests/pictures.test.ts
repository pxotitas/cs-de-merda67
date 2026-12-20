import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { POSTERS, ROAMER_PICTURES } from '../src/render/materials';

it('toda imagem da lista tem arquivo com o mesmo nome', () => {
  for (const name of [...POSTERS, ...ROAMER_PICTURES]) expect(existsSync(`public/posters/${name}.jpg`), name).toBe(true);
});
