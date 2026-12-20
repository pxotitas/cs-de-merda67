import '@fontsource/caesar-dressing/latin-400.css';
import '@fontsource/comic-neue/latin-400.css';
import '@fontsource/comic-neue/latin-700.css';
import '@fontsource/emilys-candy/latin-400.css';
import '@fontsource/mystery-quest/latin-400.css';
import './ui/style.css';
import './ui/touch.css';
import { Account } from './account/account';
import { createGate } from './account/gate';
import type { App } from './app';
import { GameAudio } from './audio/audio';
import { isTouch } from './browser/device';
import { canFullscreen, isFullscreen, setFullscreen } from './browser/fullscreen';
import { mapFromLink, rememberMap, rememberRoom, roomFromLink, shareLink } from './browser/link';
import { findMap, MAPS, mapsFor } from './map';
import { cleanCode } from './net/code';
import { CrosshairForm } from './ui/crosshairForm';
import { find } from './ui/dom';
import { fillCredits } from './ui/credits';
import { bindEscape } from './ui/escapeKey';
import { AccountPanel } from './ui/accountPanel';
import { showFailure } from './ui/failure';
import { JoinPage } from './ui/joinPage';
import { KeysForm } from './ui/keysForm';
import { bindMapPicker } from './ui/mapPicker';
import { Menu } from './ui/menu';
import { MatchForm } from './ui/matchForm';
import { RoomPanel } from './ui/roomPanel';
import { loadSettings } from './ui/settings';
import { bindSettings } from './ui/settingsForm';
import { Toast } from './ui/toast';
import { bindTurnTip } from './ui/turnTip';
import { bindUiSounds } from './ui/uiSounds';

/** Quanto o aviso de conquista fica na tela. */
const TROPHY_MS = 6000;

/** O menu aparece na hora; o motor 3D e os arquivos carregam por trás. */
async function start(): Promise<void> {
  document.body.classList.toggle('touch', isTouch);
  if (isTouch) bindTurnTip();
  const settings = loadSettings();
  const audio = new GameAudio();
  audio.volume = settings.volume;
  audio.mix = settings.mix;
  const form = bindSettings(settings, audio);
  const keys = new KeysForm();
  const crosshair = new CrosshairForm();
  bindUiSounds(document.body, audio);
  fillCredits();
  let app: App | null = null;
  let wanted = findMap(mapFromLink() ?? MAPS[0].id);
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
  const match = new MatchForm(wanted);
  const maps = bindMapPicker([...MAPS, ...mapsFor('kart')], wanted, (map) => {
    wanted = map;
    match.setMap(map);
    rememberMap(map.id);
    if (app) prepare();
  });

  const fullscreenButton = find<HTMLButtonElement>('#toggle-fullscreen');
  fullscreenButton.hidden = !canFullscreen;
  const toggleFullscreen = () => {
    setFullscreen(!isFullscreen()).catch(() => menu.say('o navegador não deixou abrir em tela cheia.'));
  };
  fullscreenButton.addEventListener('click', toggleFullscreen);
  const toast = new Toast();
  if (!isTouch) bindEscape(toast, () => audio.play('ui_ask', { gain: 0.5 }));
  document.addEventListener('fullscreenchange', () => {
    fullscreenButton.textContent = isFullscreen() ? 'sair da tela cheia' : 'tela cheia';
  });
  find('#share').addEventListener('click', async () => menu.say(await shareLink()));

  const account = new Account();
  const joining = new JoinPage();
  const panel = new RoomPanel({
    edit: () => menu.openPage('create'),
    openJoin() {
      menu.openPage('join-page');
      joining.focus();
    },
    leave: () => app?.leaveRoom(),
    switchTeam: () => app?.switchTeam(),
    kick: (id) => app?.kick(id),
    copyInvite: shareLink,
  });
  async function join(code: string): Promise<void> {
    const name = panel.nameOrAsk();
    if (!name) {
      menu.openPage('play-page');
      return;
    }
    joining.setBusy(true);
    joining.say('entrando na sala');
    try {
      await ready;
      // Sem servidor de contas ainda dá pra entrar como visitante numa sala privada.
      const ticket = account.name ? await (await account.client()).requestTicket(code).catch(() => null) : null;
      if (ticket === 'denied') throw new Error('essa sala é só pra amigos de quem criou.');
      await app!.joinRoom(code, name, ticket);
      joining.say('');
      menu.openPage('play-page');
    } catch (error) {
      joining.say((error as Error).message);
    }
    joining.setBusy(false);
  }
  joining.onJoin = (code) => void join(code);
  joining.onBack = () => menu.openPage('play-page');
  joining.onAccount = () => menu.openPage('account');
  joining.onRefresh = () => accountPanel.refresh();
  find('#join-create').addEventListener('click', () => menu.openPage('create'));
  let inRoom = false;
  match.onBack = () => menu.openPage('play-page');
  match.onSubmit = async ({ map, rules, visibility }) => {
    const name = panel.nameOrAsk();
    if (!name) {
      menu.openPage('play-page');
      return;
    }
    match.setBusy(true);
    match.say(inRoom ? 'trocando' : 'criando a sala');
    try {
      await ready;
      if (inRoom) app!.restartRoom(map, rules);
      else await app!.createRoom(map, rules, name, createGate(account, visibility));
      match.say('');
      menu.openPage('play-page');
    } catch (error) {
      match.say((error as Error).message);
    }
    match.setBusy(false);
  };
  let markReady = () => {};
  const ready = new Promise<void>((resolve) => (markReady = resolve));
  const invited = cleanCode(roomFromLink());
  if (invited) {
    joining.setCode(invited);
    if (panel.hasName) menu.openPage('join-page');
    else panel.askName();
  }

  const accountPanel = new AccountPanel(account, {
    onRooms: (rooms, friends) => joining.setRooms(rooms, friends),
    onJoin(code) {
      menu.openPage('join-page');
      void join(code);
    },
  });
  account.onChange = () => {
    panel.setAccount(account.name);
    joining.setAccount(account.name);
    match.setAccount(account.name);
    accountPanel.show();
    app?.reloadChoices();
  };
  account.onSettings = () => {
    form.reload(loadSettings());
    keys.refresh();
    crosshair.refresh();
    app?.reloadChoices();
  };
  account.resume().catch((error: Error) => accountPanel.say(error.message));

  const { createApp } = await import('./app');
  app = await createApp(settings, menu, audio, {
    onRoom(room) {
      inRoom = room !== null;
      panel.setRoom(room);
      match.setRoom(inRoom);
      menu.setRoom(room !== null);
      maps.setEnabled(!room || room.isHost);
      rememberRoom(room?.code ?? null);
    },
    onMembers(members, selfId, mode, relayed) {
      panel.setMembers(members, selfId);
      panel.setRelayed(relayed);
      panel.setMatch(mode ? `${mode} em ${wanted.name}` : `mapa: ${wanted.name}`);
    },
    onMap(map) {
      wanted = map;
      match.setMap(map);
      maps.show(map);
      rememberMap(map.id);
    },
    onIcons: (icons) => accountPanel.setIcons(icons),
    onUnlock({ name, about }) {
      toast.show(`conquista: ${name}`, about, TROPHY_MS);
      accountPanel.showTrophies();
    },
    onProgress: (text) => joining.say(text),
    onRoomEnd(reason) {
      panel.say(reason);
    },
  });
  app.setBindings(keys.bindings);
  keys.onChange = (bindings) => app!.setBindings(bindings);
  app.setCrosshair(crosshair.value);
  crosshair.onChange = (value) => app!.setCrosshair(value);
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
