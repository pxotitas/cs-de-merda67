import { Vector3 } from 'three';
import type { GameAudio, SoundName } from './audio/audio';
import { breakOf, breakablesOf, type Stuff } from './map/breaks';
import type { GameMap } from './map/types';
import { BREAK_SOUNDS } from './breakSounds';
import type { Stage } from './render/stage';
import { TIRES, ZONE, isGlass } from './sim/carHull';
import type { World } from './sim/types';

const KNOCK_SOUNDS: Partial<Record<Stuff, SoundName>> = { metal: 'clang', concreto: 'break_clay', plástico: 'break_plastic' };
const HEARD = { tire: 9, glass: 7, engine: 8, knock: 9 };

/** Barulho e cacos de carro apanhando e de coisa derrubada. */
export class WreckPresenter {
  private damage: number[] = [];
  private world: World | null = null;

  constructor(private readonly stage: Stage, private readonly audio: GameAudio, map: () => GameMap) {
    stage.arena.onKnock = (piece, at) => {
      const { stuff, toss } = breakOf(breakablesOf(map())[piece])!;
      if (toss) {
        stage.blasts.burst('arrow', at.clone().setY(at.y + 0.3), 1, stuff, 1.6);
        audio.play('impact', { gain: 1, reach: HEARD.knock, at, pitch: 0.6 + Math.random() * 0.15 });
        return;
      }
      stage.blasts.burst('crumble', at.clone().setY(at.y + 0.4), 1, stuff);
      audio.play(KNOCK_SOUNDS[stuff] ?? 'break_wood', { gain: 0.9, reach: HEARD.knock, at, pitch: 0.9 + Math.random() * 0.2 });
    };
    stage.arena.onSmash = (stuff, at, burst) => {
      if (burst) return;
      stage.blasts.burst('crumble', at, 1, stuff, 1.7);
      stage.blasts.burst('arrow', at, 1, 'concreto', 2);
      audio.play(BREAK_SOUNDS[stuff], { gain: 1, reach: HEARD.knock, at, pitch: 0.82 + Math.random() * 0.16 });
    };
  }

  update(world: World): void {
    const now = (world.cars ?? []).map((car) => car.damage);
    const fresh = world === this.world;
    world.cars?.forEach(({ x, y, z }, i) => {
      const broke = fresh ? now[i] & ~(this.damage[i] ?? 0) : 0;
      if (broke) this.show(broke, new Vector3(x, y, z));
    });
    this.damage = now;
    this.world = world;
  }

  private show(broke: number, at: Vector3): void {
    const { blasts } = this.stage;
    for (let zone = 0; zone <= ZONE.engine; zone++) {
      if (!(broke & (1 << zone))) continue;
      if (isGlass(zone)) {
        blasts.burst('crumble', at.clone().setY(at.y + 1.4), 1, 'vidro');
        this.audio.play('break_glass', { gain: 0.8, reach: HEARD.glass, at });
      } else if (zone < TIRES) {
        blasts.burst('crumble', at.clone().setY(at.y + 0.3), 1, 'metal');
        this.audio.play('tire_pop', { gain: 1, reach: HEARD.tire, at });
      } else this.audio.play('engine_die', { gain: 1, reach: HEARD.engine, at });
    }
  }
}
