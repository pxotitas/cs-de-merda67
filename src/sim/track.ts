/** Um ponto do traçado: x, z e altura. A pista passa por todos, em curva suave, e fecha no primeiro. */
export type TrackPoint = readonly [x: number, z: number, y?: number];

export interface TrackPlan {
  points: readonly TrackPoint[];
  /** Largura do asfalto. */
  width: number;
  /** Faixa lenta de cada lado, antes do muro. */
  shoulder: number;
  /** Sem muro, quem sai cai. */
  walled: boolean;
  /** Faixas que dão turbo: onde ficam na volta (0 a 1) e de que lado (-1 a 1). */
  pads?: readonly (readonly [at: number, side: number])[];
  /** Rampas que fazem voar: onde ficam na volta (0 a 1). */
  jumps?: readonly number[];
}

export interface TrackSpot {
  x: number;
  y: number;
  z: number;
  /** Pra onde a pista vai, com tamanho 1. */
  dx: number;
  dz: number;
}

/** Onde alguém está na pista: metros desde a largada, metros pro lado (direita é positivo) e altura do chão. */
export interface TrackPlace extends TrackSpot {
  along: number;
  side: number;
}

const SPACING = 3;
/** Subdivisões por trecho antes de medir a distância de verdade. */
const FINE = 24;
const SOFTEN = 16;
/** Pista que passa por cima de outra: errar a altura pesa mais que errar o lugar. */
const LEVEL_WEIGHT = 4;

function bend(a: number, b: number, c: number, d: number, t: number): number {
  return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

type Dot = [x: number, y: number, z: number];

/** Pontos na mesma distância um do outro, em volta do caminho todo. */
function spread(path: readonly Dot[]): { places: Dot[]; step: number } {
  const next = (i: number) => path[(i + 1) % path.length];
  const gaps = path.map(([x, , z], i) => Math.hypot(next(i)[0] - x, next(i)[2] - z));
  const length = gaps.reduce((sum, gap) => sum + gap, 0);
  const count = Math.round(length / SPACING);
  const step = length / count;
  let passed = 0;
  let from = 0;
  const places = Array.from({ length: count }, (_, i): Dot => {
    while (passed + gaps[from] < i * step) passed += gaps[from++];
    const t = (i * step - passed) / gaps[from];
    return [0, 1, 2].map((axis) => mix(path[from][axis], next(from)[axis], t)) as Dot;
  });
  return { places, step };
}

/** Arredonda cotovelo: cada ponto vai pro meio dos vizinhos, algumas vezes. */
function relax(path: readonly Dot[]): Dot[] {
  let dots = [...path];
  for (let i = 0; i < SOFTEN; i++) {
    dots = dots.map((dot, k) => {
      const [a, b] = [dots[(k + dots.length - 1) % dots.length], dots[(k + 1) % dots.length]];
      return dot.map((value, axis) => value / 2 + (a[axis] + b[axis]) / 4) as Dot;
    });
  }
  return dots;
}

/** Traçado fechado. Só conta: serve pro host, pro convidado e pra quem desenha. */
export class Track {
  readonly length: number;
  readonly spots: readonly TrackSpot[];
  /** Distância entre dois pontos de spots. */
  readonly step: number;

  constructor(readonly plan: TrackPlan) {
    const { points } = plan;
    const at = (i: number) => points[((i % points.length) + points.length) % points.length];
    const fine: Dot[] = [];
    for (let i = 0; i < points.length; i++) {
      const four = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      for (let k = 0; k < FINE; k++) {
        const along = (axis: 0 | 1 | 2) => bend(four[0][axis] ?? 0, four[1][axis] ?? 0, four[2][axis] ?? 0, four[3][axis] ?? 0, k / FINE);
        const [from, to] = [four[1][2] ?? 0, four[2][2] ?? 0];
        // a curva passava do ponto antes da subida e afundava o asfalto no chão
        const height = Math.min(Math.max(along(2), Math.min(from, to)), Math.max(from, to));
        fine.push([along(0), height, along(1)]);
      }
    }
    const { places, step } = spread(relax(spread(fine).places));
    const count = places.length;
    this.step = step;
    this.length = step * count;
    this.spots = places.map(([x, y, z], i) => {
      const [ax, , az] = places[(i + count - 1) % count];
      const [bx, , bz] = places[(i + 1) % count];
      const size = Math.hypot(bx - ax, bz - az);
      return { x, y, z, dx: (bx - ax) / size, dz: (bz - az) / size };
    });
  }

  /** Metros desde a largada, sempre dentro de uma volta. */
  wrap(along: number): number {
    return along - this.length * Math.floor(along / this.length);
  }

  /** De quanto andar pra ir de um lugar a outro pelo caminho curto. Negativo é pra trás. */
  gap(from: number, to: number): number {
    const ahead = this.wrap(to - from);
    return ahead > this.length / 2 ? ahead - this.length : ahead;
  }

  at(along: number, side = 0): TrackSpot {
    const place = this.wrap(along) / this.step;
    const i = Math.floor(place) % this.spots.length;
    const a = this.spots[i];
    const b = this.spots[(i + 1) % this.spots.length];
    const t = place - Math.floor(place);
    const dx = mix(a.dx, b.dx, t);
    const dz = mix(a.dz, b.dz, t);
    const size = Math.hypot(dx, dz);
    return { x: mix(a.x, b.x, t) - (dz / size) * side, y: mix(a.y, b.y, t), z: mix(a.z, b.z, t) + (dx / size) * side, dx: dx / size, dz: dz / size };
  }

  locate(x: number, y: number, z: number): TrackPlace {
    let nearest = 0;
    let least = Infinity;
    this.spots.forEach((spot, i) => {
      const cost = (spot.x - x) ** 2 + (spot.z - z) ** 2 + LEVEL_WEIGHT * (spot.y - y) ** 2;
      if (cost < least) [nearest, least] = [i, cost];
    });
    const spot = this.spots[nearest];
    const ahead = (x - spot.x) * spot.dx + (z - spot.z) * spot.dz;
    const along = this.wrap(nearest * this.step + Math.max(-this.step, Math.min(this.step, ahead)));
    const middle = this.at(along);
    return { ...middle, along, side: (z - middle.z) * middle.dx - (x - middle.x) * middle.dz };
  }
}
