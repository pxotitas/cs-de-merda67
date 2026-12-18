import type { BufferGeometry } from 'three';
import { projectUv } from '../pieces/geometry';
import { WEAPONS, type WeaponKind } from '../sim/weapons';
import { Mesher } from './mesher';
import { SUN_DIRECTION } from './sun';
import { modelOf, weaponGeometry } from './weaponMesh';
import { bar, type Dress } from './weaponParts';

type Rear = 'argola' | 'entalhe';
/** Alça de mira de cada tipo. Quem não está aqui usa luneta, ou não mira. */
const REAR: Partial<Record<WeaponKind, Rear>> = {
  pistola: 'entalhe', escopeta: 'entalhe', submetralhadora: 'argola', fuzil: 'argola', lançador: 'argola',
};

export interface Sight {
  geometry: BufferGeometry;
  /** Altura da linha de mira, a partir da mão. */
  line: number;
}

/** Folga entre a linha de mira e o ponto mais alto da arma, pra arma não tapar o alvo. */
const RAISE = 0.05;
const RING = { radius: 0.026, sides: 8, thick: 0.005 };
const NOTCH = { half: 0.013, wide: 0.009, tall: 0.02 };
const PIXELS = 7;
const cache = new Map<number, Sight | null>();

function topOf(geometry: BufferGeometry): number {
  geometry.computeBoundingBox();
  return geometry.boundingBox!.max.y;
}

function rear(kind: Rear, line: number, top: number): Dress[] {
  const stem = bar(0.012, line - top, 0.014, 0, (line + top) / 2 - (kind === 'argola' ? RING.radius : NOTCH.tall), 0);
  if (kind === 'entalhe') {
    const posts = [-1, 1].map((s) => bar(NOTCH.wide, NOTCH.tall, 0.01, s * (NOTCH.half + NOTCH.wide / 2), line - NOTCH.tall / 2, 0));
    return [['gun_dark', 1, stem, bar(NOTCH.half * 2 + NOTCH.wide * 2, 0.008, 0.01, 0, line - NOTCH.tall, 0), ...posts]];
  }
  const step = (Math.PI * 2) / RING.sides;
  const arcs = Array.from({ length: RING.sides }, (_, i) => bar(RING.thick, RING.radius * step * 1.12, 0.01, RING.radius, 0, 0).rotateZ(i * step).translate(0, line, 0));
  return [['gun_dark', 1, stem, ...arcs]];
}

/** Massa de mira: haste fina com a ponta laranja bem na linha. */
function front(line: number, from: number, z: number): Dress[] {
  const tip = 0.012;
  return [['gun_dark', 1, bar(0.006, line - tip - from, 0.008, 0, (line - tip + from) / 2, z)], ['plastic_orange', 1.6, bar(0.007, tip, 0.008, 0, line - tip / 2, z)]];
}

/** A alça levanta quando a pessoa mira. null: arma sem alça. */
export function sightOf(weapon: number): Sight | null {
  const known = cache.get(weapon);
  if (known !== undefined) return known;
  const { kind, scope } = WEAPONS[weapon];
  const type = scope ? undefined : REAR[kind];
  let sight: Sight | null = null;
  if (type) {
    const top = topOf(weaponGeometry(weapon));
    const line = top + RAISE;
    const [muzzleY, muzzleZ] = modelOf(weapon).muzzle;
    const mesher = new Mesher({ sun: SUN_DIRECTION });
    for (const [material, tint, ...parts] of [...rear(type, line, top), ...front(line, muzzleY, muzzleZ + 0.05)]) {
      for (const part of parts) {
        part.computeVertexNormals();
        mesher.add({ geometry: projectUv(part, PIXELS), material }, { tint, shadeFrom: null });
      }
    }
    sight = { geometry: mesher.build()[0].geometry, line };
  }
  cache.set(weapon, sight);
  return sight;
}
