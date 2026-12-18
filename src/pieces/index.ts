import type { Collider } from '../sim/types';
import { awning, type Awning } from './awning';
import { barrel, type Barrel } from './barrel';
import { bed, type Bed } from './bed';
import { bench, type Bench } from './bench';
import { block, type Block } from './block';
import { bush, type Bush } from './bush';
import { cart, type Cart } from './cart';
import { column, type Column } from './column';
import { container, type Container } from './container';
import { crate, type Crate } from './crate';
import { fence, type Fence } from './fence';
import { floor, type Floor } from './floor';
import { fountain, type Fountain } from './fountain';
import { hay, type Hay } from './hay';
import { hedge, type Hedge } from './hedge';
import { hill, type Hill } from './hill';
import { island, type Island } from './island';
import { lamp, type Lamp } from './lamp';
import { opening, type Opening } from './opening';
import { palm, type Palm } from './palm';
import { picture, type Picture } from './picture';
import { plants, type Plants } from './plants';
import { pot, type Pot } from './pot';
import { ramp, type Ramp } from './ramp';
import { rock, type Rock } from './rock';
import { roof, type Roof } from './roof';
import { rug, type Rug } from './rug';
import { sandbags, type Sandbags } from './sandbags';
import { shelf, type Shelf } from './shelf';
import { stairs, type Stairs } from './stairs';
import { stall, type Stall } from './stall';
import { table, type Table } from './table';
import { tank, type Tank } from './tank';
import { tomb, type Tomb } from './tomb';
import { tower, type Tower } from './tower';
import { tree, type Tree } from './tree';
import { wardrobe, type Wardrobe } from './wardrobe';
import { well, type Well } from './well';
import { windmill, type Windmill } from './windmill';
import { placeCollider } from './transform';
import type { Part, PieceKind } from './types';

export type Piece =
  | Awning
  | Barrel
  | Bed
  | Bench
  | Block
  | Bush
  | Cart
  | Column
  | Container
  | Crate
  | Fence
  | Floor
  | Fountain
  | Hay
  | Hedge
  | Hill
  | Island
  | Lamp
  | Opening
  | Palm
  | Picture
  | Plants
  | Pot
  | Ramp
  | Rock
  | Roof
  | Rug
  | Sandbags
  | Shelf
  | Stairs
  | Stall
  | Table
  | Tank
  | Tomb
  | Tower
  | Tree
  | Wardrobe
  | Well
  | Windmill;

const KINDS: { [K in Piece['kind']]: PieceKind<Extract<Piece, { kind: K }>> } = {
  awning,
  barrel,
  bed,
  bench,
  block,
  bush,
  cart,
  column,
  container,
  crate,
  fence,
  floor,
  fountain,
  hay,
  hedge,
  hill,
  island,
  lamp,
  opening,
  palm,
  picture,
  plants,
  pot,
  ramp,
  rock,
  roof,
  rug,
  sandbags,
  shelf,
  stairs,
  stall,
  table,
  tank,
  tomb,
  tower,
  tree,
  wardrobe,
  well,
  windmill,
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
