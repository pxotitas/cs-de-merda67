import { expect, it } from 'vitest';
import { rainbowAt } from '../src/render/rainbow';

it('a lã tem cor em qualquer instante, até um pouco antes do começo', () => {
  for (const seconds of [-0.01, 0, 1.3, 17.4, 17.5, 1_800_000_000.7]) {
    for (const part of rainbowAt(seconds).toArray()) expect(part, `${seconds}`).toBeGreaterThan(0);
  }
  expect(rainbowAt(0).equals(rainbowAt(1.3))).toBe(false);
});
