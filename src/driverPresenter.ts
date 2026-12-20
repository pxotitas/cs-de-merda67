import type { GameAudio } from './audio/audio';
import type { RemoteView } from './net/interpolation';
import type { Stage } from './render/stage';
import { DRIVER_SEAT, carCenter, leanOf, seatPlace, type Place } from './sim/cabin';
import { inCar, inKart, isRiding } from './sim/drive';
import { KART_HANDLING } from './sim/driveConfig';
import type { PlayerState, World } from './sim/types';

/** Olhar um pouco pra baixo mostra a pista, e não o céu. */
const DOWNWARD = -0.16;
/** Mais que isto, a câmera entra no chão ou olha o carro de cima. */
const [LOWEST, HIGHEST] = [-0.9, 0.08];
/** Sem mexer no mouse por este tempo, a câmera volta pra trás do carro. */
const PATIENCE_MS = { car: 1100, kart: 250 };
const RECENTER = 4.5;
const NEARBY = 45;
/** A câmera chega na curva um pouco depois do carro: a pressa por segundo, e o máximo que ela fica pra trás. */
const TRAIL = { ease: 5.5, most: 0.32 };
/** Giro maior que isto num quadro é resgate ou largada. */
const SNAP = 1;
/** Correndo, a visão abre aos poucos. */
const FAST_ZOOM = 0.1;
/** Turbo abre a visão: é de onde vem a sensação de velocidade. */
const BOOST_ZOOM = 0.84;
/** De energético, a vista abre um pouco. */
const RUSH_ZOOM = 0.92;

interface Look {
  yaw: number;
  pitch: number;
}

const NONE = -2;
const shortest = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

/** O que muda pra quem dirige: câmera que acompanha a curva, motor e os carros desenhados. */
export class DriverPresenter {
  private trail = 0;
  private shown: number | null = null;

  constructor(private readonly stage: Stage, private readonly audio: GameAudio) {}

  /** A cada tick: a visão gira junto com o carro. */
  follow(before: PlayerState, now: PlayerState, look: Look): void {
    if (!isRiding(now)) return;
    if (isRiding(before)) look.yaw += shortest(now.heading - before.heading);
    else Object.assign(look, { yaw: now.heading, pitch: DOWNWARD });
  }

  /** Quanto girar a câmera neste quadro: no meio de dois ticks, e atrasada em relação à curva. */
  swing(before: PlayerState, now: PlayerState, alpha: number, dt: number): number {
    if (!isRiding(now)) {
      this.shown = null;
      this.trail = 0;
      return 0;
    }
    const behind = isRiding(before) ? shortest(before.heading - now.heading) * (1 - alpha) : 0;
    const heading = now.heading + behind;
    const turned = this.shown === null ? 0 : shortest(heading - this.shown);
    this.shown = heading;
    const trail = (this.trail + (Math.abs(turned) > SNAP ? 0 : turned)) * Math.exp(-TRAIL.ease * dt);
    this.trail = Math.max(-TRAIL.most, Math.min(TRAIL.most, trail));
    return behind - this.trail;
  }

  /** lookedAt: quando a pessoa mexeu a mira pela última vez. */
  recenter(player: PlayerState, look: Look, lookedAt: number, dt: number): void {
    if (!isRiding(player) || player.out > 0) return;
    look.pitch = Math.min(HIGHEST, Math.max(LOWEST, look.pitch));
    if (performance.now() - lookedAt < (inKart(player) ? PATIENCE_MS.kart : PATIENCE_MS.car)) return;
    const ease = 1 - Math.exp(-RECENTER * dt);
    look.yaw += shortest(player.heading - look.yaw) * ease;
    look.pitch += (DOWNWARD - look.pitch) * ease;
  }

  zoomOf(player: PlayerState): number {
    if (!isRiding(player)) return player.boost > 0 ? RUSH_ZOOM : 1;
    if (player.boost > 0) return BOOST_ZOOM;
    return inKart(player) ? 1 - FAST_ZOOM * Math.min(1, Math.hypot(player.vx, player.vz) / KART_HANDLING.top) : 1;
  }

  /** De carona, o lugar certo é no carro que aparece na tela, que anda com quem dirige. */
  passengerAt({ ride, seat, out }: PlayerState, others: readonly RemoteView[], world: World): Place | null {
    const car = world.cars?.[ride];
    const driver = car && seat !== DRIVER_SEAT ? others.find((other) => other.ride === ride && other.seat === DRIVER_SEAT) : undefined;
    if (!car || !driver) return null;
    return seatPlace(carCenter(driver, driver.heading, car.cabin, driver.seat, driver.lean), driver.heading, car.cabin, seat, leanOf(out));
  }

  /** views: todo mundo, quem está aqui também. */
  update(views: readonly RemoteView[], own: RemoteView, world: World, dt: number): void {
    this.stage.rides.update(views, world, dt, performance.now() / 1000);
    const ear = this.stage.camera.position;
    const away = ({ x, z }: RemoteView) => Math.hypot(x - ear.x, z - ear.z);
    const mine = inCar(own) ? own.ride : NONE;
    const driving = views.find((view) => view.ride === mine && view.seat === DRIVER_SEAT) ?? own;
    const [nearest] = views.filter((view) => view.id !== own.id && isRiding(view) && view.seat === DRIVER_SEAT && view.ride !== mine && away(view) < NEARBY).sort((a, b) => away(a) - away(b));
    this.audio.setEngines(isRiding(own) ? driving.speed : null, nearest ? { speed: nearest.speed, at: nearest } : null, inKart(own));
  }
}
