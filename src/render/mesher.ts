import { BufferAttribute, BufferGeometry, type Vector3 } from 'three';
import type { Part } from '../pieces/types';
import { isGlowing, isVaried, layerOf } from './materials';

type Vec = [number, number, number];

export interface PartStyle {
  tint: number;
  /** Altura da base pra escurecer perto do chão, ou null pra tom único. */
  shadeFrom: number | null;
  /** Osso que move a peça. Com ele a luz sai da normal, porque a peça gira. */
  bone?: number;
}

export interface MesherOptions {
  /** Direção do sol. */
  sun: Vector3;
  /** Tamanho dos pedaços em metros. Sem ele sai uma malha só. */
  chunk?: number;
  /** Devolve true pra descartar um triângulo que ninguém vai ver. */
  skip?: (a: Vec, b: Vec, c: Vec, normal: Vec) => boolean;
  /** Recebe os cantos dos triângulos descartados. */
  rejects?: number[];
}

export interface MeshChunk {
  geometry: BufferGeometry;
  center: Vec;
}

const SHADE_HEIGHT = 1.4;
/** Marcas somadas ao número da camada. O shader em blockMaterial.ts usa os mesmos valores. */
export const GLOW = 1024;
export const VARIED = 512;
/** O sorteio do desenho se repete a cada tantos blocos. */
const CELLS = 8;

class ChunkBuilder {
  readonly positions: number[] = [];
  readonly uvs: number[] = [];
  readonly lights: number[] = [];
  readonly layers: number[] = [];
  readonly indices: number[] = [];
  readonly normals: number[] = [];
  readonly bones: number[] = [];
  private readonly seen = new Map<string, number>();

  constructor(readonly center: Vec) {}

  vertex(p: Vec, u: number, v: number, light: Vec, layer: number, normal: Vec, bone?: number): void {
    const x = p[0] - this.center[0];
    const y = p[1] - this.center[1];
    const z = p[2] - this.center[2];
    const key = `${Math.round(x * 512)},${Math.round(y * 512)},${Math.round(z * 512)},${Math.round(u * 256)},${Math.round(v * 256)},${light[0]},${light[1]},${light[2]},${layer}${bone === undefined ? '' : `,${bone},${normal.map((n) => Math.round(n * 127))}`}`;
    let index = this.seen.get(key);
    if (index === undefined) {
      index = this.layers.length;
      this.seen.set(key, index);
      this.positions.push(x, y, z);
      this.uvs.push(u, v);
      this.lights.push(light[0], light[1], light[2]);
      this.layers.push(layer);
      if (bone !== undefined) {
        this.normals.push(...normal.map((n) => Math.round(n * 127)));
        this.bones.push(bone);
      }
    }
    this.indices.push(index);
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.positions), 3));
    geometry.setAttribute('uv', new BufferAttribute(new Float32Array(this.uvs), 2));
    geometry.setAttribute('light', new BufferAttribute(new Uint8Array(this.lights), 3, true));
    geometry.setAttribute('layer', new BufferAttribute(new Uint16Array(this.layers), 1));
    if (this.bones.length > 0) {
      geometry.setAttribute('normal', new BufferAttribute(new Int8Array(this.normals), 3, true));
      geometry.setAttribute('bone', new BufferAttribute(new Uint8Array(this.bones), 1));
    }
    geometry.setIndex(this.indices);
    geometry.computeBoundingSphere();
    return geometry;
  }
}

const byte = (value: number) => Math.round(Math.min(1, Math.max(0, value)) * 255);

/** Junta peças em malhas indexadas, com luz gravada e sem as faces escondidas. */
export class Mesher {
  private readonly chunks = new Map<string, ChunkBuilder>();

  constructor(private readonly options: MesherOptions) {}

  add({ geometry, material }: Part, { tint, shadeFrom, bone }: PartStyle): void {
    const layer = layerOf(material)! + (isGlowing(material) ? GLOW : 0) + (isVaried(material) ? VARIED : 0);
    const position = geometry.getAttribute('position');
    const normals = geometry.getAttribute('normal');
    const uv = geometry.getAttribute('uv');
    const { sun, chunk, skip, rejects } = this.options;

    for (let i = 0; i < position.count; i += 3) {
      const corners = [0, 1, 2].map((k): Vec => [position.getX(i + k), position.getY(i + k), position.getZ(i + k)]);
      const [a, b, c] = corners;
      if (skip?.(a, b, c, [normals.getX(i), normals.getY(i), normals.getZ(i)])) {
        rejects?.push(...a, ...b, ...c);
        continue;
      }

      const builder = this.chunkFor((a[0] + b[0] + c[0]) / 3, (a[2] + b[2] + c[2]) / 3, chunk);
      // Desloca a textura por um múltiplo do sorteio, pra ela começar perto de zero sem trocar os desenhos.
      const u0 = Math.floor(Math.min(uv.getX(i), uv.getX(i + 1), uv.getX(i + 2)) / CELLS) * CELLS;
      const v0 = Math.floor(Math.min(uv.getY(i), uv.getY(i + 1), uv.getY(i + 2)) / CELLS) * CELLS;
      corners.forEach((corner, k) => {
        const nx = normals.getX(i + k);
        const ny = normals.getY(i + k);
        const nz = normals.getZ(i + k);
        const rise = shadeFrom === null ? 1 : Math.min(1, Math.max(0, (corner[1] - shadeFrom) / SHADE_HEIGHT));
        builder.vertex(
          corner,
          uv.getX(i + k) - u0,
          uv.getY(i + k) - v0,
          [byte(tint * (0.68 + 0.32 * rise)), byte(ny * 0.5 + 0.5), byte(nx * sun.x + ny * sun.y + nz * sun.z)],
          layer,
          [nx, ny, nz],
          bone,
        );
      });
    }
  }

  private chunkFor(x: number, z: number, size: number | undefined): ChunkBuilder {
    const i = size ? Math.floor(x / size) : 0;
    const j = size ? Math.floor(z / size) : 0;
    const key = `${i},${j}`;
    let builder = this.chunks.get(key);
    if (!builder) {
      builder = new ChunkBuilder(size ? [(i + 0.5) * size, 0, (j + 0.5) * size] : [0, 0, 0]);
      this.chunks.set(key, builder);
    }
    return builder;
  }

  build(): MeshChunk[] {
    return [...this.chunks.values()]
      .filter((chunk) => chunk.indices.length > 0)
      .map((chunk) => ({ geometry: chunk.build(), center: chunk.center }));
  }
}
