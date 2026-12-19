import type { Track, TrackSpot } from '../sim/track';
import { BOX_ROWS } from './circuit';

const LANES = [-0.66, -0.22, 0.22, 0.66];

/** As caixas de item de uma pista, na ordem dos bits de RaceView. */
export function boxesOf(mapId: string, track: Track): TrackSpot[] {
  return (BOX_ROWS.get(mapId) ?? []).flatMap((at) => LANES.map((lane) => track.at(at * track.length, (lane * track.plan.width) / 2)));
}
