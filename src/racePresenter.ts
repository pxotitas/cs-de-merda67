import type { GameAudio } from './audio/audio';
import { ITEMS, itemIndex } from './kart/items';
import { RACE_PHASE, type RaceView } from './kart/raceView';
import type { RemoteView } from './net/interpolation';
import type { Member } from './net/protocol';
import { KART_PAINTS } from './render/kartModel';
import { colorOf } from './render/palette';
import type { Stage } from './render/stage';
import type { Session } from './session/session';
import { KART_RULES } from './sim/driveConfig';
import { find } from './ui/dom';
import { RaceHud } from './ui/raceHud';
import { TrackMap } from './ui/trackMap';

const paintOf = (id: number) => colorOf(KART_PAINTS[id % KART_PAINTS.length]);
/** Segundos de frente pro lado errado até avisar. */
const WRONG_AFTER = 1;
const THUNDER = itemIndex('trovao');
const [BIG, SMALL] = KART_RULES.charges;

/** Transforma a corrida em tela, som e desenho. */
export class RacePresenter {
  private readonly hud: RaceHud;
  private map: TrackMap | null = null;
  private newestHit = 0;
  private last: RaceView | null = null;
  private backwards = 0;
  private boosting = false;

  constructor(private readonly stage: Stage, private readonly audio: GameAudio, icons: readonly string[]) {
    this.hud = new RaceHud(icons, paintOf);
  }

  /** Trocou de sessão. */
  reset({ world }: Session): void {
    this.map = world.track ? new TrackMap(find<HTMLCanvasElement>('#race-map'), world.track) : null;
    this.last = null;
    this.newestHit = this.backwards = 0;
    this.hud.hide();
  }

  update({ race, members, selfId, player, world }: Session, views: readonly RemoteView[], dt: number): void {
    this.stage.race.update(race, this.stage.camera.position, dt, performance.now() / 1000);
    if (!race || !world.track) return;
    const speed = Math.hypot(player.vx, player.vz);
    const here = world.track.locate(player.x, player.y, player.z);
    const against = speed > 4 && (player.vx * here.dx + player.vz * here.dz) / speed < -0.3;
    this.backwards = against ? this.backwards + dt : 0;
    const held = Math.abs(player.drift);
    this.hud.update(race, members, selfId, {
      speed,
      boost: player.star > 0 ? 1 : player.boost / KART_RULES.padBoost,
      drift: held / BIG[0],
      level: held >= BIG[0] ? 2 : held >= SMALL[0] ? 1 : 0,
      wrongWay: this.backwards > WRONG_AFTER,
    });
    this.map!.draw(views.map(({ id, x, z }) => ({ x, z, color: paintOf(id), own: id === selfId })));
    this.listen(race, members, selfId);
    if (player.boost > 0 && !this.boosting) this.audio.play('rocket', { gain: 0.35, pitch: 1.5 });
    this.boosting = player.boost > 0;
    this.last = race;
  }

  /** Compara com a última visão pra saber o que acabou de acontecer. */
  private listen(race: RaceView, members: readonly Member[], selfId: number): void {
    const [phase, clock, laps, , racers, , hits] = race;
    const before = this.last;
    const own = racers.find(([id]) => id === selfId);
    const was = before?.[4].find(([id]) => id === selfId);
    if (before && phase === RACE_PHASE.grid && clock <= 30 && Math.ceil(clock / 10) !== Math.ceil(before[1] / 10)) this.audio.play('ui_ask', { gain: 0.8 });
    if (before && before[0] === RACE_PHASE.grid && phase === RACE_PHASE.racing) this.audio.play('voice_fight', { gain: 0.8 });
    if (own && was) {
      const [, lap, place, item, rolling, finished] = own;
      if (item > 0 && was[3] === 0) this.audio.play('pickup', { gain: 0.8 });
      if (item > 0 && rolling === 0 && was[4] > 0) this.audio.play('ui_confirm', { gain: 0.7 });
      if (item === 0 && was[3] > 0) this.audio.play('throw', { gain: 0.8 });
      if (lap > was[1]) this.audio.play(lap === laps ? 'voice_final' : 'round_start', { gain: 0.7 });
      if (finished > 0 && was[5] === 0) this.audio.play(place === 1 ? 'match_over' : 'voice_over', { gain: 0.8 });
    }
    const nameOf = (id: number) => members.find((member) => member.id === id)?.name ?? 'alguém';
    for (const [serial, attacker, victim, kind] of hits) {
      if (serial <= this.newestHit) continue;
      this.newestHit = serial;
      const item = ITEMS[kind]?.name ?? 'alguma coisa';
      if (kind === THUNDER) this.audio.play('sky_beam', { gain: 0.5 });
      if (victim === selfId) {
        this.audio.play('break_wood', { gain: 0.9 });
        this.hud.say(attacker === selfId ? `caiu no próprio ${item}` : `${nameOf(attacker)} te pegou: ${item}`, true);
      } else if (attacker === selfId) {
        this.audio.play('hitmark', { gain: 0.7 });
        this.hud.say(`pegou ${nameOf(victim)} com ${item}`);
      }
    }
  }
}
