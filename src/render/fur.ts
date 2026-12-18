/** Pelagem: a textura de reboco do mapa tingida, pra ovelha ter a mesma pincelada do cenário. */
export const FUR_BASE = 'textures-hd/plaster.png';
const TILE = 64;
const SIDE = 2;

const RAMPS = {
  lã: ['#5a3390', '#7346ab', '#8a5cc2', '#a077d4'],
  'lã de baixo': ['#4b2a78', '#613a95', '#774cad', '#8c63c0'],
  pelo: ['#33234a', '#463262', '#574078', '#6a5090'],
  focinho: ['#5b4578', '#735b94', '#8871a8', '#9d88bb'],
} as const;

export type Fur = keyof typeof RAMPS;
const FURS = Object.keys(RAMPS) as Fur[];

/** Contraste da pincelada. No mapa ela é mais forte, mas aqui brigaria com as facetas. */
const CONTRAST = 0.13;

function rampAt(ramp: readonly string[], t: number): number[] {
  const place = Math.min(0.999, Math.max(0, t)) * (ramp.length - 1);
  const [from, to] = [ramp[Math.floor(place)], ramp[Math.floor(place) + 1]].map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
  return from.map((value, i) => value + (to[i] - value) * (place % 1));
}

/** Pinta uma folha com as quatro pelagens, cada uma repetida pra preencher o seu quarto. */
export function drawFur(base: Uint8ClampedArray, size: number): Uint8ClampedArray {
  const tones = Array.from({ length: TILE * TILE }, (_, i) => (base[i * 4] + base[i * 4 + 1] + base[i * 4 + 2]) / 3);
  const mean = tones.reduce((sum, tone) => sum + tone, 0) / tones.length;
  const spread = Math.sqrt(tones.reduce((sum, tone) => sum + (tone - mean) ** 2, 0) / tones.length);
  const quarter = size / SIDE;
  const out = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const ramp = RAMPS[FURS[Math.floor(y / quarter) * SIDE + Math.floor(x / quarter)]];
      const tone = tones[(y % TILE) * TILE + (x % TILE)];
      out.set([...rampAt(ramp, ((tone - mean) / spread) * CONTRAST + 0.5), 255], (y * size + x) * 4);
    }
  }
  return out;
}

/** Metros que cabem num quarto da folha, com 64 pixels por metro como no mapa. */
const METERS = 2;

/** De metros pra coordenada de textura. A peça precisa ter menos de 2 m. */
export function furUv(fur: Fur, u: number, v: number): [number, number] {
  const index = FURS.indexOf(fur);
  return [((index % SIDE) + u / METERS) / SIDE, 1 - (Math.floor(index / SIDE) + 1 - v / METERS) / SIDE];
}
