import { BufferAttribute, BufferGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { chamferBox, lathe } from '../pieces/geometry';
import { kitGeometry } from '../pieces/kit';
import type { Car as CarPiece } from '../pieces/car';
import type { Part } from '../pieces/types';
import { CABINS, SEAT_COUNT, seatPlace, type Cabin } from '../sim/cabin';
import { ZONE } from '../sim/carHull';
import { mergeParts } from './arenaMeshes';
import { uvOfKit } from './palette';

/** Cores de vidro na paleta do kit. O farol usa a mesma, mas fica abaixo da janela. */
const GLASS_UVS = [1, 22].map(uvOfKit);
/** O lado de dentro da lata só aparece daqui pra cima. */
const LINING_FROM = 0.55;
const CUSHION = { size: 0.46, top: 0.22, thick: 0.18, back: 0.5 };
const FLOOR = 0.4;

export interface CarModel {
  body: BufferGeometry;
  /** Um pedaço de vidro por zona, de ZONE.windshield a ZONE.rightGlass. */
  panes: BufferGeometry[];
}

interface Triangle {
  positions: number[];
  uvs: number[];
}

function trianglesOf(geometry: BufferGeometry): Triangle[] {
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  return Array.from({ length: position.count / 3 }, (_, t) => {
    const corners = [0, 1, 2].map((corner) => t * 3 + corner);
    return { positions: corners.flatMap((i) => [position.getX(i), position.getY(i), position.getZ(i)]), uvs: corners.flatMap((i) => [uv.getX(i), uv.getY(i)]) };
  });
}

function join(triangles: readonly Triangle[]): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(triangles.flatMap(({ positions }) => positions)), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(triangles.flatMap(({ uvs }) => uvs)), 2));
  geometry.computeVertexNormals();
  return geometry;
}

const middle = ({ positions }: Triangle, axis: number) => (positions[axis] + positions[axis + 3] + positions[axis + 6]) / 3;
/** A placa do táxi também é dessa cor, mas fica em cima do teto. */
const isPane = (triangle: Triangle, { belt, roof }: Cabin) =>
  middle(triangle, 1) > belt - 0.06 && middle(triangle, 1) < roof && GLASS_UVS.some(([u, v]) => Math.abs(triangle.uvs[0] - u) < 1e-4 && Math.abs(triangle.uvs[1] - v) < 1e-4);
const flipped = ({ positions, uvs }: Triangle): Triangle => ({
  positions: [...positions.slice(0, 3), ...positions.slice(6, 9), ...positions.slice(3, 6)],
  uvs: [...uvs.slice(0, 2), ...uvs.slice(4, 6), ...uvs.slice(2, 4)],
});

/** Em qual janela este vidro está. O lado vale quando o triângulo olha mais pra ele que pra frente. */
function zoneOf({ positions: [ax, ay, az, bx, by, bz, cx, cy, cz] }: Triangle): number {
  const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
  const nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  if (Math.abs(nx) > Math.abs(nz)) return nx < 0 ? ZONE.leftGlass : ZONE.rightGlass;
  return nz < 0 ? ZONE.windshield : ZONE.rearGlass;
}

/** Bancos, volante e chão. */
function interior(cabin: Cabin): Part[] {
  const parts: Part[] = [{ geometry: chamferBox(cabin.half * 2, 0.04, cabin.back - cabin.front, 0.01, 0, FLOOR, (cabin.back + cabin.front) / 2), material: 'gun_dark' }];
  for (let seat = 0; seat < SEAT_COUNT; seat++) {
    const { x, y, z } = seatPlace({ x: 0, y: 0, z: 0 }, 0, cabin, seat, 0);
    const top = y + CUSHION.top;
    parts.push({ geometry: chamferBox(CUSHION.size, CUSHION.thick, CUSHION.size, 0.05, x, top - CUSHION.thick, z), material: 'burlap' });
    parts.push({ geometry: chamferBox(CUSHION.size, CUSHION.back, 0.12, 0.05, x, top, z + CUSHION.size / 2 + 0.05), material: 'burlap' });
  }
  const driver = seatPlace({ x: 0, y: 0, z: 0 }, 0, cabin, 0, 0);
  parts.push({ geometry: lathe([[0.17, 0], [0.17, 0.035], [0.13, 0.035]], 10).rotateX(1.15).translate(driver.x, driver.y + 0.62, driver.z - 0.48), material: 'gun_dark' });
  return parts;
}

export function buildCar({ model = 'sedan', paint }: Pick<CarPiece, 'model' | 'paint'>): CarModel {
  const cabin = CABINS[model];
  const all = trianglesOf(kitGeometry(model, paint));
  const metal = all.filter((triangle) => !isPane(triangle, cabin));
  const lining = metal.filter((triangle) => middle(triangle, 1) > LINING_FROM).map(flipped);
  const glass = all.filter((triangle) => isPane(triangle, cabin));
  const pane = (zone: number) => join(glass.filter((triangle) => zoneOf(triangle) === zone));
  return {
    body: mergeParts([{ geometry: join([...metal, ...lining]), material: 'palette' }, ...interior(cabin)]),
    panes: [ZONE.windshield, ZONE.rearGlass, ZONE.leftGlass, ZONE.rightGlass].map(pane),
  };
}

/** Os vidros que sobraram, numa malha só. null quando não sobrou nenhum. */
export function glassLeft({ panes }: CarModel, gone: number): BufferGeometry | null {
  const left = panes.filter((pane, i) => !(gone & (1 << (ZONE.windshield + i))) && pane.getAttribute('position').count > 0);
  return left.length > 0 ? mergeGeometries(left) : null;
}
