import { unpackFlags } from './protocol';

export interface RemoteView {
  id: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  /** Velocidade horizontal, pra animar o passo. */
  speed: number;
  grounded: boolean;
  crouched: boolean;
  dead: boolean;
  weapon: number;
}

interface Sample {
  time: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  flags: number;
  weapon: number;
}

const KEEP_SECONDS = 1;
/** Salto maior que isto é respawn: aparece no lugar novo em vez de atravessar o mapa. */
const TELEPORT = 4;

function mixAngle(a: number, b: number, t: number): number {
  const turn = Math.PI * 2;
  const difference = ((((b - a + Math.PI) % turn) + turn) % turn) - Math.PI;
  return a + difference * t;
}

/** Guarda as últimas posições dos outros e desenha entre duas delas, um pouco no passado. */
export class Interpolation {
  private readonly tracks = new Map<number, Sample[]>();
  /** Diferença entre o relógio do host e o daqui. */
  private offset: number | null = null;

  /** delay: quantos segundos atrás desenhar. Precisa cobrir a variação da rede. */
  constructor(private readonly delay: number) {}

  /** hostTime e now em segundos. */
  push(hostTime: number, now: number, others: readonly (readonly number[])[]): void {
    const measured = hostTime - now;
    if (this.offset === null || Math.abs(measured - this.offset) > 0.5) this.offset = measured;
    // Pacote adiantado vale mais que atrasado: atraso é só a rede engasgando.
    else this.offset += (measured - this.offset) * (measured > this.offset ? 0.2 : 0.01);

    const present = new Set<number>();
    for (const [id, x, y, z, yaw, pitch, flags, weapon] of others) {
      present.add(id);
      const track = this.tracks.get(id) ?? [];
      this.tracks.set(id, track);
      if (track.length > 0 && track[track.length - 1].time >= hostTime) continue;
      track.push({ time: hostTime, x, y, z, yaw, pitch, flags, weapon });
      while (track.length > 2 && track[0].time < hostTime - KEEP_SECONDS) track.shift();
    }
    for (const id of this.tracks.keys()) if (!present.has(id)) this.tracks.delete(id);
  }

  /** Instante do host que está sendo mostrado agora, em segundos. */
  shownAt(now: number): number {
    return now + (this.offset ?? 0) - this.delay;
  }

  views(now: number): RemoteView[] {
    const time = this.shownAt(now);
    return [...this.tracks].map(([id, track]) => {
      let next = track.findIndex((sample) => sample.time > time);
      if (next === -1) next = track.length - 1;
      const b = track[next];
      const a = track[Math.max(0, next - 1)];
      const span = b.time - a.time;
      const distance = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      const t = span > 0 && distance < TELEPORT ? Math.max(0, Math.min(1, (time - a.time) / span)) : 1;
      const mix = (from: number, to: number) => from + (to - from) * t;
      const moving = span > 0 && distance < TELEPORT && time <= b.time + 0.1;
      return {
        id,
        x: mix(a.x, b.x),
        y: mix(a.y, b.y),
        z: mix(a.z, b.z),
        yaw: mixAngle(a.yaw, b.yaw, t),
        pitch: mix(a.pitch, b.pitch),
        speed: moving ? Math.hypot(b.x - a.x, b.z - a.z) / span : 0,
        weapon: b.weapon,
        ...unpackFlags(b.flags),
      };
    });
  }
}
