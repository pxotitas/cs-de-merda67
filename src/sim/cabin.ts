import { PLAYER, TICK_RATE } from './config';

/** Medidas de dentro do carro, em metros, a partir do meio dele no chão. Frente negativa, como o norte. */
export interface Cabin {
  /** Altura onde começa o vidro, e a do teto. */
  belt: number;
  roof: number;
  /** Onde ficam o para-brisa e o vidro de trás. */
  front: number;
  back: number;
  /** Metade da largura na altura do vidro, e metade do comprimento da lataria. */
  half: number;
  length: number;
  /** Fileiras de banco. */
  rows: readonly [front: number, back: number];
  /** Eixos. */
  axles: readonly [front: number, back: number];
}

export type CarModel = 'sedan' | 'taxi' | 'jipe' | 'kombi';

export const CABINS: Record<CarModel, Cabin> = {
  sedan: { belt: 1.07, roof: 1.72, front: -0.75, back: 1.1, half: 0.71, length: 2.05, rows: [-0.08, 0.68], axles: [-1.1, 1.02] },
  taxi: { belt: 1.06, roof: 1.66, front: -0.82, back: 1.15, half: 0.7, length: 2.1, rows: [-0.12, 0.7], axles: [-1.2, 1.12] },
  jipe: { belt: 1.16, roof: 1.86, front: -0.85, back: 1.75, half: 0.72, length: 2.1, rows: [-0.12, 0.85], axles: [-1.18, 0.87] },
  kombi: { belt: 1.2, roof: 1.95, front: -1.3, back: 2, half: 0.72, length: 2.2, rows: [-0.6, 0.6], axles: [-1.26, 1.16] },
};

export const DRIVER_SEAT = 0;
export const SEAT_COUNT = 4;
const SEAT_SIDE = 0.35;
/** Topo da cabeça de quem está sentado, e a altura do quadril, a partir dos pés. */
const SITTING_HEIGHT = 1.35;
const SITTING_HIP = 0.25;
const HEADROOM = 0.04;
/** Com o corpo pra fora a pessoa senta na janela. */
const SILL = { out: 0.2, up: 0.03 };

export const LEAN = {
  /** Ticks pra sair pela janela. Só atira depois disso. */
  ticks: 9,
  /** Quanto fica lá fora depois do último tiro. */
  linger: Math.round(0.6 * TICK_RATE),
  /** Chacoalho do carro na mira: conta como andar nesta fração da velocidade. */
  shake: 0.1,
};

export interface Place {
  x: number;
  y: number;
  z: number;
}

/** -1 na esquerda, 1 na direita. O motorista é o primeiro da esquerda. */
export const sideOf = (seat: number): number => (seat % 2 === 0 ? -1 : 1);
/** De 0, sentado, a 1, todo pra fora. */
export const leanOf = (out: number): number => Math.min(1, out / LEAN.ticks);

/** Dos pés de quem está no banco até o meio do carro no chão: direita, cima e trás. lean vai de 0 a 1. */
function offsetOf({ belt, roof, half, rows }: Cabin, seat: number, lean: number): [right: number, up: number, back: number] {
  const inside = roof - HEADROOM - SITTING_HEIGHT;
  const outside = belt - SITTING_HIP + SILL.up;
  const side = SEAT_SIDE + (half + SILL.out - SEAT_SIDE) * lean;
  return [sideOf(seat) * side, inside + (outside - inside) * lean, rows[seat >> 1]];
}

/** Soma (sign 1) ou tira (sign -1) o lugar do banco de uma posição. */
function shifted({ x, y, z }: Place, yaw: number, cabin: Cabin, seat: number, lean: number, sign: number): Place {
  const [right, up, back] = offsetOf(cabin, seat, lean);
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  return { x: x + sign * (right * cos + back * sin), y: y + sign * up, z: z + sign * (back * cos - right * sin) };
}

/** Onde ficam os pés de quem está neste banco. */
export const seatPlace = (center: Place, yaw: number, cabin: Cabin, seat: number, lean: number): Place => shifted(center, yaw, cabin, seat, lean, 1);
/** O caminho contrário: o meio do carro a partir de quem está nele. */
export const carCenter = (feet: Place, yaw: number, cabin: Cabin, seat: number, lean: number): Place => shifted(feet, yaw, cabin, seat, lean, -1);

/** Altura dos olhos de quem está sentado, a partir do chão. */
export const seatedEye = ({ roof }: Cabin): number => roof - HEADROOM - SITTING_HEIGHT + PLAYER.crouchHeight - PLAYER.eyeBelowTop;
