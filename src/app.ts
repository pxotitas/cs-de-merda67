import type { GameAudio } from './audio/audio';
import { captureKeys, isFullscreen, setFullscreen } from './browser/fullscreen';
import { lockMouse } from './browser/mouse';
import { keepAwake } from './browser/wakeLock';
import { Game } from './game';
import { Controls } from './input/controls';
import { FrameLoop } from './loop';
import type { GameMap } from './map/types';
import { loadAssets } from './render/assets';
import { PlayerCamera } from './render/playerCamera';
import { AutoScale } from './render/resolution';
import { setScreenPlaying } from './render/screen';
import { Stage } from './render/stage';
import { DebugPanel } from './ui/debug';
import { find } from './ui/dom';
import { Hud } from './ui/hud';
import type { Menu } from './ui/menu';
import { Radar } from './ui/radar';
import type { Settings } from './ui/settings';

const SCREEN_RANGE = 24;

export interface App {
  loadMap(map: GameMap): void;
  play(): Promise<void>;
  leave(): void;
  applySettings(): void;
}

export async function createApp(settings: Settings, menu: Menu, audio: GameAudio): Promise<App> {
  const canvas = find<HTMLCanvasElement>('#game');
  const [assets] = await Promise.all([loadAssets(), audio.load()]);
  const autoScale = new AutoScale();
  const resolution = () => ({ resolution: settings.resolution, stretch: settings.stretch, autoScale: autoScale.scale });
  const stage = new Stage(canvas, assets, settings.antialias, resolution());
  const controls = new Controls(canvas);
  const playerCamera = new PlayerCamera();
  const debug = new DebugPanel();
  const hud = new Hud();
  const radar = new Radar();
  const antialiasAtStart = settings.antialias;

  let game: Game;
  let map: GameMap;
  let started = false;
  let backToFullscreen = false;
  let screenClock = 0;

  function drawFrame(dt: number): void {
    playerCamera.update(stage.camera, game.before, game.player, game.alpha, controls.look, dt);
    stage.render(true);
  }

  const loop = new FrameLoop((dt) => {
    const begin = performance.now();
    game.advance(dt);
    stage.arms.update(game.player, controls.look, dt);
    hud.update(game.player, dt);
    if (settings.radar) radar.update(game.player, controls.look.yaw);
    screenClock -= dt;
    if (screenClock <= 0) {
      screenClock = 0.3;
      setScreenPlaying(stage.nearestScreen() < SCREEN_RANGE);
    }
    drawFrame(dt);
    debug.update(dt, performance.now() - begin, game.player, stage);
    if (settings.resolution === 'auto' && autoScale.track(dt * 1000)) stage.setResolution(resolution(), settings.crisp);
    if (settings.fps !== 'vsync') stage.markFrame();
  }, () => stage.gpuReady());

  document.addEventListener('pointerlockchange', () => {
    const playing = controls.locked;
    if (playing) {
      started = true;
      autoScale.restart();
      loop.start();
    } else {
      loop.stop();
      audio.setSteps(false);
      setScreenPlaying(false);
    }
    if (started) menu.setState(playing ? 'closed' : 'paused');
    void keepAwake(playing);
  });
  document.addEventListener('fullscreenchange', () => {
    void captureKeys(settings.captureKeys);
  });
  addEventListener('resize', () => {
    autoScale.reset();
    stage.setResolution(resolution(), settings.crisp);
    if (started && !controls.locked) drawFrame(0);
  });
  document.addEventListener('visibilitychange', () => audio.setPaused(document.hidden));
  addEventListener('beforeunload', (e) => {
    if (controls.locked) e.preventDefault();
  });

  return {
    loadMap(next) {
      map = next;
      stage.setMap(map, Date.now() % 100000);
      game = new Game(map, controls, audio, () => playerCamera.reset());
      radar.setWorld(game.world, map.halfSize);
    },
    async play() {
      audio.unlock();
      audio.play('click', 0.5);
      menu.say('');
      const wantsFullscreen = settings.fullscreen || backToFullscreen || isFullscreen();
      if (!(await lockMouse(canvas))) {
        menu.say('o navegador não liberou o mouse. clique de novo.');
        return;
      }
      backToFullscreen = wantsFullscreen;
      if (!wantsFullscreen || isFullscreen()) return;
      await setFullscreen(true).catch(() => undefined);
      // Alguns sistemas soltam o mouse na troca de tela.
      if (!controls.locked && !(await lockMouse(canvas))) menu.say('clique pra voltar ao jogo.');
    },
    leave() {
      started = false;
      backToFullscreen = isFullscreen();
      game = new Game(map, controls, audio, () => playerCamera.reset());
      menu.setState('home');
    },
    applySettings() {
      if (settings.antialias !== antialiasAtStart) {
        location.reload();
        return;
      }
      controls.sensitivity = settings.sensitivity;
      audio.volume = settings.volume;
      autoScale.reset();
      stage.setResolution(resolution(), settings.crisp);
      stage.setShadows(settings.shadows);
      loop.setLimit(settings.fps);
      hud.apply(settings);
      void captureKeys(settings.captureKeys);
      if (started && !controls.locked) drawFrame(0);
    },
  };
}
