import '@fontsource-variable/outfit';
import '@fontsource-variable/pixelify-sans';
import './ui/style.css';
import { GameAudio } from './audio/audio';
import { Game } from './game';
import { Controls } from './input/controls';
import { vila } from './map/vila';
import { createWorld } from './map/world';
import { createMapMesh } from './render/mapMesh';
import { loadMaterials } from './render/materials';
import { PlayerCamera } from './render/playerCamera';
import { createStage } from './render/stage';
import { DebugPanel } from './ui/debug';
import { createMenu } from './ui/menu';
import { loadSettings, type Settings } from './ui/settings';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const settings = loadSettings();
const stage = createStage(canvas);
const controls = new Controls(canvas);
const audio = new GameAudio();
const playerCamera = new PlayerCamera();
const debug = new DebugPanel();
const game = new Game(createWorld(vila), controls, audio, vila.spawns[2]);
let started = false;

function apply({ sensitivity, volume, resolution, shadows }: Settings): void {
  controls.sensitivity = sensitivity;
  audio.volume = volume;
  stage.setResolution(resolution);
  stage.setShadows(shadows);
}

const menu = createMenu(
  settings,
  async () => {
    audio.unlock();
    audio.play('click', 0.5);
    try {
      await controls.lock();
    } catch {
      menu.say('o navegador ainda não liberou o mouse, tenta de novo em um segundo');
    }
  },
  apply,
);

document.addEventListener('pointerlockchange', () => {
  if (controls.locked) started = true;
  else audio.setSteps(false);
  menu.setOpen(!controls.locked);
});

function orbit(time: number): void {
  const angle = time * 0.00004 + 0.9;
  stage.camera.position.set(Math.cos(angle) * 24, 13, Math.sin(angle) * 30);
  stage.camera.lookAt(0, 1, 0);
}

let last = performance.now();
function frame(now: number): void {
  const dt = (now - last) / 1000;
  last = now;
  if (controls.locked) game.advance(dt);
  if (started) {
    playerCamera.update(stage.camera, game.before, game.player, game.alpha, controls.look, dt);
  } else {
    orbit(now);
  }
  stage.render(dt);
  debug.update(dt, game.player, stage.renderer);
  requestAnimationFrame(frame);
}

try {
  const [materials] = await Promise.all([loadMaterials(), audio.load()]);
  stage.scene.add(createMapMesh(vila, materials));
  apply(settings);
  menu.ready();
  requestAnimationFrame(frame);
} catch (error) {
  console.error(error);
  menu.fail('algum arquivo não chegou, recarrega a página');
}
