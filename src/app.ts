import type { Group } from 'three';
import { GameAudio } from './audio/audio';
import { canFullscreen, isFullscreen, setFullscreen } from './browser/fullscreen';
import { mapFromLink, rememberMap, shareLink } from './browser/link';
import { keepAwake } from './browser/wakeLock';
import { Game } from './game';
import { Controls } from './input/controls';
import { findMap, MAPS } from './map';
import type { GameMap } from './map/types';
import { Arms } from './render/arms';
import { createMapMesh, disposeMapMesh } from './render/mapMesh';
import { loadMaterials } from './render/materials';
import { PlayerCamera } from './render/playerCamera';
import { setScreenPlaying } from './render/screen';
import { createStage } from './render/stage';
import { DebugPanel } from './ui/debug';
import { find } from './ui/dom';
import { Hud } from './ui/hud';
import { bindMapPicker } from './ui/mapPicker';
import { createMenu } from './ui/menu';
import { Radar } from './ui/radar';
import { loadSettings } from './ui/settings';
import { bindSettings } from './ui/settingsForm';

export async function startApp(): Promise<void> {
  const canvas = find<HTMLCanvasElement>('#game');
  const settings = loadSettings();
  const stage = createStage(canvas);
  const controls = new Controls(canvas);
  const audio = new GameAudio();
  const playerCamera = new PlayerCamera();
  const debug = new DebugPanel();
  const hud = new Hud();
  const radar = new Radar();
  const [materials] = await Promise.all([loadMaterials(), audio.load()]);
  const arms = new Arms(materials);

  let game: Game;
  let mesh: Group | null = null;
  let started = false;

  function apply(): void {
    controls.sensitivity = settings.sensitivity;
    audio.volume = settings.volume;
    stage.setResolution({ scale: settings.resolution, retro: settings.retro });
    stage.setShadows(settings.shadows);
    hud.apply(settings);
  }

  function loadMap(map: GameMap): void {
    if (mesh) disposeMapMesh(mesh);
    mesh = createMapMesh(map, materials, Date.now() % 100000);
    stage.scene.add(mesh);
    stage.setMap(map);
    arms.setAtmosphere(map.atmosphere);
    game = new Game(map, controls, audio, () => playerCamera.reset());
    radar.setWorld(game.world, map.halfSize);
    started = false;
  }

  const menu = createMenu(async () => {
    audio.unlock();
    audio.play('click', 0.5);
    if (settings.fullscreen && canFullscreen) await setFullscreen(true).catch(() => undefined);
    try {
      await controls.lock();
    } catch {
      menu.say('o navegador ainda não liberou o mouse, tenta de novo em um segundo');
    }
  });

  const first = findMap(mapFromLink());
  bindSettings(settings, apply);
  bindMapPicker(MAPS, first, (map) => {
    loadMap(map);
    rememberMap(map.id);
    menu.setFresh();
  });

  const fullscreenButton = find<HTMLButtonElement>('#toggle-fullscreen');
  fullscreenButton.hidden = !canFullscreen;
  fullscreenButton.addEventListener('click', () => {
    setFullscreen(!isFullscreen()).catch(() => menu.say('o navegador não deixou abrir em tela cheia'));
  });
  document.addEventListener('fullscreenchange', () => {
    fullscreenButton.textContent = isFullscreen() ? 'sair da tela cheia' : 'tela cheia';
  });
  find<HTMLButtonElement>('#share').addEventListener('click', async () => menu.say(await shareLink()));

  document.addEventListener('pointerlockchange', () => {
    const playing = controls.locked;
    if (playing) started = true;
    else audio.setSteps(false);
    menu.setOpen(!playing);
    setScreenPlaying(playing);
    void keepAwake(playing);
  });
  document.addEventListener('visibilitychange', () => audio.setPaused(document.hidden));
  addEventListener('beforeunload', (e) => {
    if (controls.locked) e.preventDefault();
  });

  function orbit(time: number): void {
    const { halfSize, voidY, ground } = game.map;
    const angle = time * 0.00004 + 0.9;
    const height = ground ? 14 : -voidY + 12;
    stage.camera.position.set(Math.cos(angle) * halfSize[0] * 1.2, height, Math.sin(angle) * halfSize[1] * (ground ? 1.05 : 0.6));
    stage.camera.lookAt(0, ground ? 1 : 5, 0);
  }

  let last = performance.now();
  function frame(now: number): void {
    const dt = (now - last) / 1000;
    last = now;
    if (controls.locked) {
      game.advance(dt);
      arms.update(game.player, controls.look, dt);
      hud.update(game.player, dt);
      if (settings.radar) radar.draw(game.player, controls.look.yaw);
    }
    if (started) playerCamera.update(stage.camera, game.before, game.player, game.alpha, controls.look, dt);
    else orbit(now);
    stage.render(dt, started ? arms : null);
    debug.update(dt, game.player, stage.renderer);
    requestAnimationFrame(frame);
  }

  loadMap(first);
  apply();
  menu.ready();
  requestAnimationFrame(frame);
}
