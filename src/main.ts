import '@fontsource-variable/pixelify-sans';
import './ui/style.css';
import type { App } from './app';
import { GameAudio } from './audio/audio';
import { canFullscreen, isFullscreen, setFullscreen } from './browser/fullscreen';
import { mapFromLink, rememberMap, rememberRoom, roomFromLink, shareLink } from './browser/link';
import { findMap, MAPS } from './map';
import { cleanCode } from './net/code';
import { find } from './ui/dom';
import { showFailure } from './ui/failure';
import { bindMapPicker } from './ui/mapPicker';
import { Menu } from './ui/menu';
import { RoomPanel } from './ui/roomPanel';
import { loadSettings } from './ui/settings';
import { bindSettings } from './ui/settingsForm';

/** O menu aparece na hora; o motor 3D e os arquivos carregam por trás. */
async function start(): Promise<void> {
  const settings = loadSettings();
  const form = bindSettings(settings);
  let app: App | null = null;
  let wanted = findMap(mapFromLink());
  let pending: ReturnType<typeof setTimeout>;

  const menu = new Menu(
    () => void app?.play(),
    () => app?.leave(),
  );

  /** Espera um instante pra imagem de fundo trocar antes de montar o mapa. */
  const prepare = () => {
    menu.setBusy(true);
    clearTimeout(pending);
    pending = setTimeout(() => {
      app!.loadMap(wanted);
      menu.setBusy(false);
    }, 60);
  };
  const maps = bindMapPicker(MAPS, wanted, (map) => {
    wanted = map;
    rememberMap(map.id);
    if (app) prepare();
  });

  const fullscreenButton = find<HTMLButtonElement>('#toggle-fullscreen');
  fullscreenButton.hidden = !canFullscreen;
  const toggleFullscreen = () => {
    setFullscreen(!isFullscreen()).catch(() => menu.say('o navegador não deixou abrir em tela cheia.'));
  };
  fullscreenButton.addEventListener('click', toggleFullscreen);
  addEventListener('keydown', (e) => {
    if (e.code !== 'F11' || !canFullscreen) return;
    e.preventDefault();
    if (!e.repeat) toggleFullscreen();
  });
  document.addEventListener('fullscreenchange', () => {
    fullscreenButton.textContent = isFullscreen() ? 'sair da tela cheia' : 'tela cheia';
  });
  find('#share').addEventListener('click', async () => menu.say(await shareLink()));

  const panel = new RoomPanel({
    create: async (name) => {
      await ready;
      await app!.createRoom(wanted, name);
    },
    join: async (code, name) => {
      await ready;
      await app!.joinRoom(cleanCode(code), name);
    },
    leave: () => app?.leaveRoom(),
    switchTeam: () => app?.switchTeam(),
    copyInvite: shareLink,
  });
  let markReady = () => {};
  const ready = new Promise<void>((resolve) => (markReady = resolve));
  const invited = cleanCode(roomFromLink());
  if (invited) {
    menu.openWindow('room');
    panel.invite(invited);
  }

  const { createApp } = await import('./app');
  app = await createApp(settings, menu, new GameAudio(), {
    onRoom(room) {
      panel.setRoom(room);
      menu.setRoom(room !== null);
      maps.setEnabled(!room || room.isHost);
      rememberRoom(room?.code ?? null);
      if (room) menu.openWindow('room');
    },
    onMembers: (members, selfId) => panel.setMembers(members, selfId),
    onMap(map) {
      wanted = map;
      maps.show(map);
      rememberMap(map.id);
    },
    onRoomEnd(reason) {
      menu.openWindow('room');
      panel.say(reason);
    },
  });
  app.applySettings();
  form.onChange(() => app!.applySettings());
  app.loadMap(wanted);
  menu.setBusy(false);
  markReady();
}

if (document.createElement('canvas').getContext('webgl2')) {
  start().catch((error: unknown) => {
    console.error(error);
    showFailure('algo não carregou, recarrega a página.');
  });
} else {
  showFailure('o jogo precisa de WebGL 2: ligue a aceleração de hardware nas configurações do navegador.');
}
