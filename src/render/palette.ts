import kit from '../pieces/kit.json';

/** Cores chapadas pra modelo sem textura: fantasias, carros, comidas e projéteis. */
const NAMED = {
  papelão: '#b98a56', fita: '#e8d9a8', preto: '#1c1a1e', branco: '#f4f1ea', cinza: '#b9c0c6', grafite: '#4a4e57',
  vermelho: '#c62f2b', laranja: '#f2701c', amarelo: '#ffd21f', verde: '#3f9d4a', azul: '#3a78d8', rosa: '#ff86b4',
  roxo: '#4a3263', 'roxo escuro': '#2e1e42', 'roxo claro': '#644684', lilás: '#9a63c4', violeta: '#b98be0',
  pele: '#d9c9b8', 'pele sombra': '#bfae9d', bronze: '#c98a5c', 'bronze escuro': '#a86c43',
  crosta: '#b06a2c', miolo: '#f3dda4', fritura: '#d99a3d', 'fritura escura': '#b87526', 'fritura clara': '#ecb95c',
  tela: '#5fd0e8', madeira: '#8a5a33', ferro: '#8d949c',
  'tinta vermelha': '#b8332c', 'tinta amarela': '#eeb21f', 'tinta azul': '#2f62b3', 'tinta branca': '#e7e4dc', 'tinta verde': '#4d7f3a',
  'verde-oliva': '#6f7440', chifre: '#c9b48a',
  moletom: '#a3a8a6', 'moletom escuro': '#858a89', 'moletom claro': '#bcc1be', jeans: '#2c3040', couro: '#7b4a26', ouro: '#f2b632', 'azul escuro': '#26355e', vinho: '#5f1420', breu: '#15131d', 'verde claro': '#7cc95e', lava: '#ff5a1f',
} as const;

export type Color = keyof typeof NAMED;

export const colorOf = (color: Color): string => NAMED[color];

/** Quadradinhos por lado. Uma cor por quadradinho. */
export const PALETTE_SIDE = 16;
export const PALETTE: readonly string[] = [...Object.values(NAMED), ...kit.palette];
const NAMES = Object.keys(NAMED);
const FIRST_OF_KIT = NAMES.length;

/** Centro do quadradinho de uma cor, em coordenada de textura. */
function cellOf(index: number): [u: number, v: number] {
  return [((index % PALETTE_SIDE) + 0.5) / PALETTE_SIDE, 1 - (Math.floor(index / PALETTE_SIDE) + 0.5) / PALETTE_SIDE];
}

export const uvOfColor = (color: Color): [number, number] => cellOf(NAMES.indexOf(color));
/** index é a posição na paleta de kit.json. */
export const uvOfKit = (index: number): [number, number] => cellOf(FIRST_OF_KIT + index);

export function drawPalette(size: number): Uint8ClampedArray {
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  const cell = size / PALETTE_SIDE;
  PALETTE.forEach((color, i) => {
    context.fillStyle = color;
    context.fillRect((i % PALETTE_SIDE) * cell, Math.floor(i / PALETTE_SIDE) * cell, cell, cell);
  });
  return context.getImageData(0, 0, size, size).data;
}
