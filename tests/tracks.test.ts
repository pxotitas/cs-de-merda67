import { describe, expect, it } from 'vitest';
import { BOX_ROWS } from '../src/kart/circuit';
import { KartPilot } from '../src/kart/pilot';
import { TRACKS } from '../src/kart/tracks';
import { MAPS } from '../src/map';
import { createWorld } from '../src/map/world';
import { TICK } from '../src/sim/config';
import { KART } from '../src/sim/drive';
import { DRIVE } from '../src/sim/driveConfig';
import { createPlayer, stepPlayer } from '../src/sim/player';
import { Track } from '../src/sim/track';

/** Menos que isto não dá pra fazer sem bater nem com a velocidade de hoje. */
const TIGHTEST = 11;
/** Altura que separa dois trechos que se cruzam. */
const STOREY = 4.5;

it('são doze pistas, e nenhuma entra nos outros modos', () => {
  expect(TRACKS).toHaveLength(12);
  expect(new Set(TRACKS.map(({ id }) => id)).size).toBe(12);
  for (const track of TRACKS) expect(MAPS).not.toContain(track);
});

describe.each(TRACKS.map((map) => [map.name, map] as const))('%s', (_, map) => {
  const track = new Track(map.track!);
  const { width, shoulder } = map.track!;

  it('tem tamanho de corrida e curva que dá pra fazer', () => {
    expect(track.length).toBeGreaterThan(800);
    expect(track.length).toBeLessThan(1400);
    track.spots.forEach((spot, i) => {
      const next = track.spots[(i + 3) % track.spots.length];
      const turn = Math.acos(Math.min(1, spot.dx * next.dx + spot.dz * next.dz));
      expect((track.step * 3) / Math.max(1e-6, turn), `curva em ${spot.x.toFixed()} ${spot.z.toFixed()}`).toBeGreaterThan(TIGHTEST);
      expect(Math.abs(next.y - spot.y) / (track.step * 3), `ladeira em ${spot.x.toFixed()} ${spot.z.toFixed()}`).toBeLessThan(0.3);
    });
  });

  it('um trecho não invade o outro', () => {
    const room = width + shoulder * 2 + 0.8;
    track.spots.forEach((a, i) => track.spots.forEach((b, j) => {
      const along = Math.abs(track.gap(i * track.step, j * track.step));
      if (along < room * 1.7 || Math.abs(a.y - b.y) > STOREY) return;
      expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.x.toFixed()} ${a.z.toFixed()} com ${b.x.toFixed()} ${b.z.toFixed()}`).toBeGreaterThan(room);
    }));
  });

  it('tem fileira de item e dez vagas de largada na pista', () => {
    expect(BOX_ROWS.get(map.id)!.length).toBeGreaterThanOrEqual(3);
    expect(map.spawns).toHaveLength(10);
    for (const { x, y, z } of map.spawns) expect(Math.abs(track.locate(x, y, z).side)).toBeLessThan(width / 2);
  });

  it('achar o lugar e ir até ele dão no mesmo', () => {
    for (let along = 1; along < track.length; along += 17) {
      const { x, y, z } = track.at(along, 2);
      const place = track.locate(x, y, z);
      expect(Math.abs(track.gap(place.along, along))).toBeLessThan(1.2);
      expect(place.side).toBeCloseTo(2, 0);
    }
  });

  it('um bot completa a volta', () => {
    const world = createWorld(map);
    const [start] = map.spawns;
    const p = { ...createPlayer(start.x, start.y + DRIVE.kartSeat, start.z), ride: KART, heading: start.yaw };
    const pilot = new KartPilot({ pace: 1, lane: 0, drifts: 0.3, patience: 100 });
    let gone = 0;
    let last = track.locate(p.x, p.y, p.z).along;
    let falls = 0;
    let seconds = 0;
    for (; seconds < 90 && gone < track.length + 20; seconds += TICK) {
      const before = p.spin;
      stepPlayer(p, pilot.drive(Math.round(seconds / TICK), p, track).input, world, TICK);
      if (p.spin > before) falls++;
      const { along } = track.locate(p.x, p.y, p.z);
      gone += track.gap(last, along);
      last = along;
    }
    console.log(map.id, Math.round(track.length), `${seconds.toFixed(1)}s`, `caiu ${falls}`);
    expect(gone).toBeGreaterThan(track.length);
    expect(falls).toBeLessThanOrEqual(1);
  });
});
