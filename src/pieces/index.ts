import type { Collider } from '../sim/types';
import { barrel, type Barrel } from './barrel';
import { block, type Block } from './block';
import { bush, type Bush } from './bush';
import { crate, type Crate } from './crate';
import { fence, type Fence } from './fence';
import { floor, type Floor } from './floor';
import { fountain, type Fountain } from './fountain';
import { hill, type Hill } from './hill';
import { lamp, type Lamp } from './lamp';
import { opening, type Opening } from './opening';
import { plants, type Plants } from './plants';
import { rock, type Rock } from './rock';
import { roof, type Roof } from './roof';
import { sandbags, type Sandbags } from './sandbags';
import { stairs, type Stairs } from './stairs';
import { stall, type Stall } from './stall';
import { tower, type Tower } from './tower';
import { tree, type Tree } from './tree';
import { placeCollider } from './transform';
import type { Part, PieceKind } from './types';

export type Piece =
  | Barrel
  | Block
  | Bush
  | Crate
  | Fence
  | Floor
  | Fountain
  | Hill
  | Lamp
  | Opening
  | Plants
  | Rock
  | Roof
  | Sandbags
  | Stairs
  | Stall
  | Tower
  | Tree;

const KINDS: { [K in Piece['kind']]: PieceKind<Extract<Piece, { kind: K }>> } = {
  barrel,
  block,
  bush,
  crate,
  fence,
  floor,
  fountain,
  hill,
  lamp,
  opening,
  plants,
  rock,
  roof,
  sandbags,
  stairs,
  stall,
  tower,
  tree,
};

function kindOf(piece: Piece): PieceKind<Piece> {
  return KINDS[piece.kind] as PieceKind<Piece>;
}

export function collidersOf(piece: Piece): Collider[] {
  return kindOf(piece)
    .colliders(piece)
    .map((c) => placeCollider(c, piece));
}

export function partsOf(piece: Piece): Part[] {
  const [x, y, z] = piece.at;
  const parts = kindOf(piece).build(piece);
  for (const { geometry } of parts) {
    geometry.rotateY(((piece.turn ?? 0) * Math.PI) / 2).translate(x, y, z);
  }
  return parts;
}
