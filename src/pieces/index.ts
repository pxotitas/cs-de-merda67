import type { Collider } from '../sim/types';
import { awning, type Awning } from './awning';
import { barrel, type Barrel } from './barrel';
import { barTable, type BarTable } from './barTable';
import { bed, type Bed } from './bed';
import { bench, type Bench } from './bench';
import { block, type Block } from './block';
import { bridge, type Bridge } from './bridge';
import { building, type Building } from './building';
import { bush, type Bush } from './bush';
import { cannon, type Cannon } from './cannon';
import { capstone, type Capstone } from './capstone';
import { car, type Car } from './car';
import { cart, type Cart } from './cart';
import { chair, type Chair } from './chair';
import { coffin, type Coffin } from './coffin';
import { column, type Column } from './column';
import { container, type Container } from './container';
import { corner, type Corner } from './corner';
import { crate, type Crate } from './crate';
import { deck, type Deck } from './deck';
import { dish, type Dish } from './dish';
import { fence, type Fence } from './fence';
import { fragile, type Fragile } from './fragile';
import { flag, type Flag } from './flag';
import { floor, type Floor } from './floor';
import { fountain, type Fountain } from './fountain';
import { goal, type Goal } from './goal';
import { hay, type Hay } from './hay';
import { hedge, type Hedge } from './hedge';
import { hill, type Hill } from './hill';
import { island, type Island } from './island';
import { lamp, type Lamp } from './lamp';
import { opening, type Opening } from './opening';
import { palm, type Palm } from './palm';
import { parasol, type Parasol } from './parasol';
import { payphone, type Payphone } from './payphone';
import { picture, type Picture } from './picture';
import { plants, type Plants } from './plants';
import { pole, type Pole } from './pole';
import { pot, type Pot } from './pot';
import { prop, type Prop } from './prop';
import { ramp, type Ramp } from './ramp';
import { ring, type Ring } from './ring';
import { rock, type Rock } from './rock';
import { roof, type Roof } from './roof';
import { rug, type Rug } from './rug';
import { sandbags, type Sandbags } from './sandbags';
import { shelf, type Shelf } from './shelf';
import { snowman, type Snowman } from './snowman';
import { stairs, type Stairs } from './stairs';
import { stall, type Stall } from './stall';
import { table, type Table } from './table';
import { tank, type Tank } from './tank';
import { tomb, type Tomb } from './tomb';
import { tower, type Tower } from './tower';
import { track, type TrackPiece } from './track';
import { tree, type Tree } from './tree';
import { wall, type Wall } from './wall';
import { wardrobe, type Wardrobe } from './wardrobe';
import { waterTank, type WaterTank } from './waterTank';
import { well, type Well } from './well';
import { windmill, type Windmill } from './windmill';
import { placeCollider } from './transform';
import type { Part, PieceKind } from './types';

export type Piece =
  | Awning
  | Barrel
  | BarTable
  | Bed
  | Bench
  | Block
  | Bridge
  | Building
  | Bush
  | Cannon
  | Capstone
  | Car
  | Cart
  | Chair
  | Coffin
  | Column
  | Container
  | Corner
  | Crate
  | Deck
  | Dish
  | Fence
  | Flag
  | Floor
  | Fountain
  | Fragile
  | Goal
  | Hay
  | Hedge
  | Hill
  | Island
  | Lamp
  | Opening
  | Palm
  | Parasol
  | Payphone
  | Picture
  | Plants
  | Pole
  | Pot
  | Prop
  | Ramp
  | Ring
  | Rock
  | Roof
  | Rug
  | Sandbags
  | Shelf
  | Snowman
  | Stairs
  | Stall
  | Table
  | Tank
  | Tomb
  | Tower
  | TrackPiece
  | Tree
  | Wall
  | Wardrobe
  | WaterTank
  | Well
  | Windmill;

const KINDS: { [K in Piece['kind']]: PieceKind<Extract<Piece, { kind: K }>> } = {
  awning,
  barrel,
  barTable,
  bed,
  bench,
  block,
  bridge,
  building,
  bush,
  cannon,
  capstone,
  car,
  cart,
  chair,
  coffin,
  column,
  container,
  corner,
  crate,
  deck,
  dish,
  fence,
  flag,
  floor,
  fountain,
  fragile,
  goal,
  hay,
  hedge,
  hill,
  island,
  lamp,
  opening,
  palm,
  parasol,
  payphone,
  picture,
  plants,
  pole,
  pot,
  prop,
  ramp,
  ring,
  rock,
  roof,
  rug,
  sandbags,
  shelf,
  snowman,
  stairs,
  stall,
  table,
  tank,
  tomb,
  tower,
  track,
  tree,
  wall,
  wardrobe,
  waterTank,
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
