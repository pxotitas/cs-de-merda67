/** Pelagem: a textura de reboco do mapa tingida, pra ovelha ter a mesma pincelada do cenário. */
export const FUR_BASE = 'textures-hd/plaster.png';
const TILE = 64;
const SIDE = 2;

const FURS = ['lã', 'lã de baixo', 'pelo', 'focinho'] as const;
export type Fur = (typeof FURS)[number];

/** Cada pelagem é uma folha, com quatro tons do escuro pro claro em cada parte. */
const COATS = {
  roxa: {
    lã: ['#5a3390', '#7346ab', '#8a5cc2', '#a077d4'],
    'lã de baixo': ['#4b2a78', '#613a95', '#774cad', '#8c63c0'],
    pelo: ['#33234a', '#463262', '#574078', '#6a5090'],
    focinho: ['#5b4578', '#735b94', '#8871a8', '#9d88bb'],
  },
  escura: {
    lã: ['#2c1c44', '#3b2759', '#4b336e', '#5e4385'],
    'lã de baixo': ['#22153a', '#2f1f4b', '#3d295d', '#4c356f'],
    pelo: ['#3d2b57', '#4f3a6e', '#624a84', '#765d99'],
    focinho: ['#6a5487', '#806a9d', '#9681b1', '#ab98c4'],
  },
  clara: {
    lã: ['#9c79c8', '#b192d8', '#c5aae6', '#d8c3f1'],
    'lã de baixo': ['#8c69b9', '#a081ca', '#b499da', '#c8b1e8'],
    pelo: ['#7a59a6', '#8f6eb9', '#a384ca', '#b79bd9'],
    focinho: ['#bda3d6', '#cdb7e2', '#dccbec', '#eaddf5'],
  },
  grisalha: {
    lã: ['#8f88a6', '#a59eb9', '#bab4cb', '#cec9db'],
    'lã de baixo': ['#7c7494', '#918aa8', '#a69fba', '#bab4cb'],
    pelo: ['#5d4f78', '#70628c', '#8476a0', '#988bb2'],
    focinho: ['#857a9c', '#9b91b0', '#b0a7c3', '#c4bdd4'],
  },
  branca: {
    lã: ['#c9c2c8', '#ddd7da', '#ece8e8', '#f8f5f2'],
    'lã de baixo': ['#b7afb8', '#cbc4ca', '#dcd6da', '#ebe6e7'],
    pelo: ['#8d7f86', '#a3959a', '#b8abae', '#ccc1c2'],
    focinho: ['#c9a9a4', '#d8bcb5', '#e5cec7', '#f0dfd8'],
  },
  preta: {
    lã: ['#17131c', '#231d2a', '#302838', '#3e3547'],
    'lã de baixo': ['#100d14', '#1a1520', '#251f2c', '#312939'],
    pelo: ['#1d1822', '#2a2330', '#382f3f', '#473d4f'],
    focinho: ['#3a303f', '#4a3f50', '#5b4f61', '#6d6073'],
  },
  caramelo: {
    lã: ['#2b1d1a', '#3a2824', '#4a342e', '#5c423a'],
    'lã de baixo': ['#231715', '#30211d', '#3e2b26', '#4d3730'],
    pelo: ['#8a5d43', '#a06e50', '#b48060', '#c69372'],
    focinho: ['#a97557', '#bb8766', '#cc9977', '#dbac8b'],
  },
  dourada: {
    lã: ['#b57a14', '#d79a1c', '#f0bb34', '#ffdc6a'],
    'lã de baixo': ['#99640f', '#bb8217', '#d9a128', '#f0c04a'],
    pelo: ['#7d5a2a', '#977036', '#b08645', '#c79d58'],
    focinho: ['#b98f58', '#cba46c', '#dbb881', '#e9cc98'],
  },
  ruiva: {
    lã: ['#7a2413', '#96301a', '#b34022', '#cf5730'],
    'lã de baixo': ['#641c0f', '#7e2715', '#99331b', '#b54527'],
    pelo: ['#8f8a86', '#a5a09b', '#bab5af', '#cfcac4'],
    focinho: ['#b3a49b', '#c6b8af', '#d8cbc2', '#e8ddd5'],
  },
  comum: {
    lã: ['#d3d0ca', '#e2e0da', '#f0eee9', '#fbfaf7'],
    'lã de baixo': ['#bdbab3', '#d0cdc6', '#e0ddd7', '#efede8'],
    pelo: ['#b08d74', '#c4a189', '#d4b49c', '#e2c6b0'],
    focinho: ['#c79f8b', '#d8b3a0', '#e5c5b4', '#f0d6c8'],
  },
} satisfies Record<string, Record<Fur, readonly string[]>>;

export type Coat = keyof typeof COATS;
export const COAT_NAMES = Object.keys(COATS) as Coat[];

/** Contraste da pincelada. No mapa ela é mais forte, mas aqui brigaria com as facetas. */
const CONTRAST = 0.13;

function rampAt(ramp: readonly string[], t: number): number[] {
  const place = Math.min(0.999, Math.max(0, t)) * (ramp.length - 1);
  const [from, to] = [ramp[Math.floor(place)], ramp[Math.floor(place) + 1]].map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
  return from.map((value, i) => value + (to[i] - value) * (place % 1));
}

/** Pinta a folha de uma pelagem, com cada parte repetida pra preencher o seu quarto. */
export function drawFur(coat: Coat, base: Uint8ClampedArray, size: number): Uint8ClampedArray {
  const tones = Array.from({ length: TILE * TILE }, (_, i) => (base[i * 4] + base[i * 4 + 1] + base[i * 4 + 2]) / 3);
  const mean = tones.reduce((sum, tone) => sum + tone, 0) / tones.length;
  const spread = Math.sqrt(tones.reduce((sum, tone) => sum + (tone - mean) ** 2, 0) / tones.length);
  const quarter = size / SIDE;
  const out = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const ramp = COATS[coat][FURS[Math.floor(y / quarter) * SIDE + Math.floor(x / quarter)]];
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
