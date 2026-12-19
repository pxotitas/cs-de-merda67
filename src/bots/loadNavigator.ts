import type { GameMap } from '../map/types';
import type { World } from '../sim/types';
import { trianglesOf } from './geometry';
import { Navigator } from './navigator';
import type { NavData } from './navmesh';

const ready = new WeakMap<GameMap, Promise<Navigator>>();

/** Monta a malha fora da linha principal: no mapa maior leva quase um segundo. */
export function loadNavigator(map: GameMap, world: World): Promise<Navigator> {
  let navigator = ready.get(map);
  if (!navigator) {
    navigator = build(map, world);
    ready.set(map, navigator);
  }
  return navigator;
}

function build(map: GameMap, world: World): Promise<Navigator> {
  const { x, y, z } = map.spawns[0];
  const worker = new Worker(new URL('./navmesh.worker.ts', import.meta.url), { type: 'module' });
  return new Promise<Navigator>((resolve, reject) => {
    worker.onmessage = ({ data }: MessageEvent<NavData>) => resolve(new Navigator(data));
    worker.onerror = () => {
      ready.delete(map);
      reject(new Error('a malha dos bots não carregou'));
    };
    worker.postMessage({ triangles: trianglesOf([...world.solid, ...world.surf, ...(world.parked ?? [])], map.halfSize), start: [x, y, z] });
  }).finally(() => worker.terminate());
}
