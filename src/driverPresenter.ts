import type { GameAudio } from './audio/audio';
import type { RemoteView } from './net/interpolation';
import type { Stage } from './render/stage';
import { inKart, isRiding } from './sim/drive';
import type { PlayerState, World } from './sim/types';

/** Olhar um pouco pra baixo mostra a pista, e não o céu. */
const DOWNWARD = -0.16;
/** Mais que isto, a câmera entra no chão ou olha o carro de cima. */
const [LOWEST, HIGHEST] = [-0.9, 0.08];
/** Sem mexer no mouse por este tempo, a câmera volta pra trás do carro. */
const PATIENCE_MS = { car: 1100, kart: 250 };
const RECENTER = 4.5;
const NEARBY = 45;
/** Turbo abre a visão: é de onde vem a sensação de velocidade. */
const BOOST_ZOOM = 0.84;

interface Look {
  yaw: number;
  pitch: number;
}

const shortest = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

/** O que muda pra quem dirige: câmera que acompanha a curva, motor e os carros desenhados. */
export class DriverPresenter {
  constructor(private readonly stage: Stage, private readonly audio: GameAudio) {}

  /** A cada tick: a visão gira junto com o carro. */
  follow(before: PlayerState, now: PlayerState, look: Look): void {
    if (!isRiding(now)) return;
    if (isRiding(before)) look.yaw += shortest(now.heading - before.heading);
    else Object.assign(look, { yaw: now.heading, pitch: DOWNWARD });
  }

  /** lookedAt: quando a pessoa mexeu a mira pela última vez. */
  recenter(player: PlayerState, look: Look, lookedAt: number, dt: number): void {
    if (!isRiding(player)) return;
    look.pitch = Math.min(HIGHEST, Math.max(LOWEST, look.pitch));
    if (performance.now() - lookedAt < (inKart(player) ? PATIENCE_MS.kart : PATIENCE_MS.car)) return;
    const ease = 1 - Math.exp(-RECENTER * dt);
    look.yaw += shortest(player.heading - look.yaw) * ease;
    look.pitch += (DOWNWARD - look.pitch) * ease;
  }

  zoomOf(player: PlayerState): number {
    return isRiding(player) && player.boost > 0 ? BOOST_ZOOM : 1;
  }

  /** views: todo mundo, quem está aqui também. */
  update(views: readonly RemoteView[], own: RemoteView, world: World, dt: number): void {
    this.stage.rides.update(views, world, dt, performance.now() / 1000);
    const ear = this.stage.camera.position;
    const away = ({ x, z }: RemoteView) => Math.hypot(x - ear.x, z - ear.z);
    const [nearest] = views.filter((view) => view.id !== own.id && isRiding(view) && away(view) < NEARBY).sort((a, b) => away(a) - away(b));
    this.audio.setEngines(isRiding(own) ? own.speed : null, nearest ? { speed: nearest.speed, at: nearest } : null, inKart(own));
  }
}
