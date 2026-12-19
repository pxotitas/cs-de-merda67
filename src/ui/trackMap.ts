import type { Track } from '../sim/track';

const SIDE = 190;
const PAD = 16;

export interface Dot {
  x: number;
  z: number;
  color: string;
  own: boolean;
}

/** Mapinha da pista inteira, com todo mundo em cima. O norte fica pra cima. */
export class TrackMap {
  private readonly path = new Path2D();
  private readonly scale: number;
  private readonly middle: readonly [number, number];
  private readonly context: CanvasRenderingContext2D;
  private readonly ratio = Math.min(2, devicePixelRatio);

  constructor(canvas: HTMLCanvasElement, private readonly track: Track) {
    const reach = (axis: 'x' | 'z') => {
      const values = track.spots.map((spot) => spot[axis]);
      return [Math.min(...values), Math.max(...values)];
    };
    const [[west, east], [north, south]] = [reach('x'), reach('z')];
    this.middle = [(west + east) / 2, (north + south) / 2];
    this.scale = (SIDE - PAD * 2) / Math.max(east - west, south - north);
    canvas.width = canvas.height = SIDE * this.ratio;
    this.context = canvas.getContext('2d')!;
    for (const spot of track.spots) this.path.lineTo(...this.place(spot));
    this.path.closePath();
  }

  private place({ x, z }: { x: number; z: number }): [number, number] {
    return [SIDE / 2 + (x - this.middle[0]) * this.scale, SIDE / 2 + (z - this.middle[1]) * this.scale];
  }

  draw(dots: readonly Dot[]): void {
    const { context } = this;
    context.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    context.clearRect(0, 0, SIDE, SIDE);
    context.lineJoin = 'round';
    for (const [width, color] of [[11, '#0e0908'], [7, '#f4e9d2']] as const) {
      context.lineWidth = width;
      context.strokeStyle = color;
      context.stroke(this.path);
    }
    const line = this.track.at(0);
    const [x, y] = this.place(line);
    context.save();
    context.translate(x, y);
    context.rotate(Math.atan2(line.dz, line.dx));
    context.fillStyle = '#c4161c';
    context.fillRect(-2, -6, 4, 12);
    context.restore();
    for (const dot of [...dots].sort((a, b) => Number(a.own) - Number(b.own))) {
      const [px, py] = this.place(dot);
      const half = dot.own ? 6 : 4;
      context.fillStyle = dot.own ? '#ffe21a' : '#0e0908';
      context.fillRect(px - half - 2, py - half - 2, half * 2 + 4, half * 2 + 4);
      context.fillStyle = dot.color;
      context.fillRect(px - half, py - half, half * 2, half * 2);
    }
  }
}
