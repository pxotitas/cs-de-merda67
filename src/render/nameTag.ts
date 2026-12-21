import { CanvasTexture, LinearFilter, Sprite, SpriteMaterial, SRGBColorSpace } from 'three';
import type { Team } from '../map/types';
import type { Member } from '../net/protocol';
import type { RemoteView } from '../net/interpolation';
import { inKart } from '../sim/drive';

const COLORS: Record<Team, string> = { blue: '#a9cdff', red: '#ffb3a6' };
const HEIGHT = 48;

/** Nome em cima da cabeça. Some atrás das paredes, pra não entregar ninguém. */
export const createNameTag = (name: string, team: Team): Sprite => createLabel(name, COLORS[team]);

export function shouldShowNameTag(view: Pick<RemoteView, 'id' | 'dead' | 'ride'>, team: Team, own: Pick<Member, 'id' | 'team'>): boolean {
  return !view.dead && view.id !== own.id && (team === own.team || inKart(view));
}

export function createLabel(name: string, color: string, grow = 1): Sprite {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d')!;
  const font = "700 32px 'Comic Sans MS', 'Comic Neue', cursive";
  context.font = font;
  canvas.width = Math.ceil(context.measureText(name).width) + 20;
  canvas.height = HEIGHT;
  context.font = font;
  context.textBaseline = 'middle';
  context.lineWidth = 7;
  context.lineJoin = 'round';
  context.strokeStyle = 'rgb(0 0 0 / 0.75)';
  context.strokeText(name, 10, HEIGHT / 2);
  context.fillStyle = color;
  context.fillText(name, 10, HEIGHT / 2);

  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.minFilter = LinearFilter;
  map.generateMipmaps = false;
  const sprite = new Sprite(new SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, sizeAttenuation: false }));
  const size = 0.045 * grow;
  sprite.scale.set((size * canvas.width) / HEIGHT, size, 1);
  sprite.center.set(0.5, 0);
  return sprite;
}

export function disposeNameTag({ material }: Sprite): void {
  material.map?.dispose();
  material.dispose();
}
