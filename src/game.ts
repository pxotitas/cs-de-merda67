import type { GameAudio } from './audio/audio';
import type { Controls } from './input/controls';
import type { GameMap } from './map/types';
import { createWorld } from './map/world';
import { MOVE, TICK } from './sim/config';
import { createPlayer, stepPlayer } from './sim/player';
import type { PlayerState, World } from './sim/types';

const MAX_FRAME = 0.1;

/** Roda a simulação em ticks fixos, não importa o fps. */
export class Game {
  readonly world: World;
  player!: PlayerState;
  before!: PlayerState;
  /** Quanto do próximo tick já passou (0 a 1), pra interpolar a câmera. */
  alpha = 0;
  private pending = 0;
  private spawnIndex = 0;

  constructor(
    readonly map: GameMap,
    private readonly controls: Controls,
    private readonly audio: GameAudio,
    private readonly onRespawn: () => void,
  ) {
    this.world = createWorld(map);
    this.respawn();
  }

  respawn(): void {
    const spawns = this.map.spawns.filter((s) => s.team === 'blue');
    const spawn = spawns[this.spawnIndex++ % spawns.length];
    this.player = createPlayer(spawn.x, spawn.y, spawn.z);
    this.before = { ...this.player };
    Object.assign(this.controls.look, { yaw: spawn.yaw, pitch: 0 });
    this.onRespawn();
  }

  advance(dt: number): void {
    this.pending += Math.min(dt, MAX_FRAME);
    while (this.pending >= TICK) {
      this.pending -= TICK;
      this.tick();
    }
    this.alpha = this.pending / TICK;
  }

  private tick(): void {
    const input = this.controls.read();
    this.before = { ...this.player };
    stepPlayer(this.player, input, this.world, TICK);

    const { grounded, crouched, vx, vz, vy, y } = this.player;
    if (y < this.map.voidY) {
      this.respawn();
      return;
    }
    if (this.before.grounded && vy > 0) this.audio.play('jump', 0.35);
    if (!this.before.grounded && grounded && this.before.vy < -4) this.audio.play('land', 0.8);
    this.audio.setSteps(grounded && !crouched && Math.hypot(vx, vz) > MOVE.walkSpeed + 0.4);
  }
}
