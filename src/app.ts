import { Vector3 } from 'three';
import type { GameAudio } from './audio/audio';
import { isTouch } from './browser/device';
import { canFullscreen, holdLandscape, isFullscreen, setFullscreen } from './browser/fullscreen';
import { lockMouse } from './browser/mouse';
import { keepAwake } from './browser/wakeLock';
import { traceShot } from './combat/trace';
import { CombatPresenter } from './combatPresenter';
import { keyName, type Bindings } from './input/bindings';
import { aimGrip } from './input/aimGrip';
import { lookAtTarget, selectTarget } from './input/targetLock';
import { Controls } from './input/controls';
import { TouchPad } from './input/touchPad';
import { FrameLoop } from './loop';
import type { GameMap } from './map/types';
import { packGear, unpackGear } from './net/gear';
import type { RemoteView } from './net/interpolation';
import type { Member } from './net/protocol';
import { BackgroundTicker } from './net/ticker';
import { loadAssets } from './render/assets';
import { PlayerCamera } from './render/playerCamera';
import { QUALITY } from './render/quality';
import { AutoScale } from './render/resolution';
import { placeCamera, VIEWPOINTS } from './render/viewpoint';
import { setScreenPlaying } from './render/screen';
import { Stage } from './render/stage';
import type { Gate, Room, RoomEvents } from './session/room';
import { MODES, respawnsIn, type MatchRules } from './session/match';
import type { Session, SessionHooks } from './session/session';
import { currentWeapon, spreadOf } from './sim/combat';
import { PLAYER } from './sim/config';
import { heightOf } from './sim/player';
import type { World } from './sim/types';
import { createSolo } from './session/solo';
import { canSee } from './sight';
import { NextbotPresenter } from './nextbotPresenter';
import { RacePresenter } from './racePresenter';
import { createSoloRace } from './session/soloRace';
import { DriverPresenter } from './driverPresenter';
import { isRiding } from './sim/drive';
import { SkyWrath } from './skyWrath';
import { ObjectivePresenter, type Holder } from './objectivePresenter';
import { lookThrough, Spectator } from './spectator';
import type { Achievement } from './achievements/list';
import { Tracker } from './achievements/tracker';
import { Footsteps } from './footsteps';
import { leanOf } from './sim/cabin';
import { playStepSounds } from './stepSounds';
import { ShopPresenter } from './shopPresenter';
import { WreckPresenter } from './wreckPresenter';
import { Arsenal } from './ui/arsenal';
import { HotbarForm } from './ui/hotbarForm';
import { Blindness } from './ui/blindness';
import { Chat } from './ui/chat';
import { CombatFeedback } from './ui/combatFeedback';
import { MatchHud } from './ui/matchHud';
import { Wardrobe } from './ui/wardrobe';
import type { Crosshair } from './ui/crosshair';
import { DebugPanel } from './ui/debug';
import { find } from './ui/dom';
import { Hud } from './ui/hud';
import type { Menu } from './ui/menu';
import { showUseKey } from './ui/objectiveHud';
import { SitHint } from './ui/sitHint';
import { Radar } from './ui/radar';
import { Scoreboard } from './ui/scoreboard';
import type { Settings } from './ui/settings';
import { TouchForm } from './ui/touchForm';

const SCREEN_RANGE = 24;
/** Com a câmera mais colada que isto, o próprio boneco só atrapalha. */
const BODY_ROOM = 0.7;
const AIM_REACH = 90;
const ZOOM_EASE = 18;
/** Alvo colado entortaria demais o tiro. */
const AIM_NEAREST = 4;
const shortest = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const STRAIGHT = { yaw: 0, pitch: 0 };
/** Sem quadro por este tempo (aba escondida, janela coberta), o relógio de fundo assume. */
const STALLED = 0.05;
/** O motor dos bots só baixa quando alguém joga sozinho. */
const navigate = async (map: GameMap, world: World) => (await import('./bots/loadNavigator')).loadNavigator(map, world);
/** A parte de rede só baixa quando alguém abre uma sala. */
const network = () => import('./session/room');

export interface AppEvents {
  onRoom(room: Room | null): void;
  /** mode: o modo da partida, ou null se ainda não chegou. */
  onMembers(members: readonly Member[], selfId: number, mode: string | null, relayed: boolean): void;
  onMap(map: GameMap): void;
  /** Como vai a entrada na sala. */
  onProgress(text: string): void;
  /** A sala acabou sem o jogador pedir. */
  onRoomEnd(reason: string): void;
  /** As figuras das armas e dos bichos ficaram prontas. */
  onIcons(icons: { weapons: readonly string[]; characters: readonly string[] }): void;
  onUnlock(achievement: Achievement): void;
}

export interface App {
  /** Sozinho troca de mapa na hora; numa sala, leva todo mundo junto. */
  loadMap(map: GameMap): void;
  play(): Promise<void>;
  leave(): void;
  createRoom(map: GameMap, rules: MatchRules, name: string, gate: Gate): Promise<void>;
  joinRoom(code: string, name: string, ticket: string | null): Promise<void>;
  /** Relê armas e personagem salvos, quando a conta traz outros. */
  reloadChoices(): void;
  /** Só o host: troca o modo e o mapa da sala. */
  restartRoom(map: GameMap, rules: MatchRules): void;
  leaveRoom(): void;
  switchTeam(): void;
  kick(id: number): void;
  applySettings(): void;
  setBindings(bindings: Bindings): void;
  setCrosshair(crosshair: Crosshair): void;
}

export async function createApp(settings: Settings, menu: Menu, audio: GameAudio, events: AppEvents): Promise<App> {
  const canvas = find<HTMLCanvasElement>('#game');
  const [assets] = await Promise.all([loadAssets(QUALITY[settings.graphics].detail), audio.load()]);
  const autoScale = new AutoScale();
  const resolution = () => ({ resolution: settings.resolution, stretch: settings.stretch, autoScale: autoScale.scale, supersample: QUALITY[settings.graphics].supersample });
  const stage = new Stage(canvas, assets, settings.antialias, resolution(), QUALITY[settings.graphics].detail);
  const controls = new Controls(canvas);
  const touch = isTouch ? new TouchPad(controls) : null;
  const touchForm = touch && new TouchForm(touch);
  const playerCamera = new PlayerCamera();
  const debug = new DebugPanel();
  const icons = stage.drawIcons();
  const hud = new Hud(icons.weapons);
  const arsenal = new Arsenal(icons.weapons);
  const hotbar = new HotbarForm(icons.weapons, arsenal.loadout);
  const wardrobe = new Wardrobe(icons.characters, (...frame) => stage.turntable.draw(...frame));
  const scoreboard = new Scoreboard(icons.characters);
  const feedback = new CombatFeedback(icons.weapons);
  const matchHud = new MatchHud(audio);
  const blindness = new Blindness();
  const radar = new Radar();
  const chat = new Chat();
  const spectator = new Spectator();
  const objective = new ObjectivePresenter(stage, audio);
  const sitHint = new SitHint();
  const driver = new DriverPresenter(stage, audio);
  const nextbot = new NextbotPresenter(stage, audio);
  const footsteps = new Footsteps(audio);
  const tracker = new Tracker((achievement) => {
    audio.play('good_news', { gain: 0.8 });
    events.onUnlock(achievement);
  });
  events.onIcons(icons);
  const wreck = new WreckPresenter(stage, audio, () => session.map);
  const shop = new ShopPresenter(stage, audio, controls, icons.weapons, () => session, () => arsenal.loadout, async () => isTouch || lockMouse(canvas));
  const race = new RacePresenter(stage, audio, icons.items);
  const antialiasAtStart = settings.antialias;

  let session: Session;
  let room: Room | null = null;
  let started = false;
  let backToFullscreen = false;
  let screenClock = 0;
  let advancedAt = performance.now();
  let drawnAt = performance.now();
  let matchStart = performance.now();
  let openArsenal = false;
  let others: readonly RemoteView[] = [];
  let snacksTaken = 0;
  let viewpoint: (typeof VIEWPOINTS)[number] = 'primeira';
  let shownZoom = 1;
  let aiming = 0;
  let targetLockOn = false;
  let targetId: number | null = null;

  const presenter = new CombatPresenter(stage, audio, feedback, () => ({
    map: session.map,
    selfId: session.selfId,
    members: session.members,
    others,
  }), (strength) => playerCamera.jolt(strength), (at, radius) => blindness.flash(stage.camera, session.world, at, radius));

  const wrath = new SkyWrath(stage, audio, (strength) => playerCamera.jolt(strength));

  const hooks: SessionHooks = {
    onRespawn(yaw) {
      Object.assign(controls.look, { yaw, pitch: 0 });
      playerCamera.reset();
      touch?.unlatch();
    },
    onStep(before, now) {
      playStepSounds(audio, before, now);
      // Quem chega no banco tá olhando pro encosto: sentar vira a pessoa pra frente.
      driver.follow(before, now, controls.look);
      const seat = before.sitting < 0 && session.world.spots?.[now.sitting];
      if (seat) Object.assign(controls.look, { yaw: seat.yaw, pitch: 0 });
    },
    onShot: (event) => presenter.onShot(event),
    onHurt: (event) => presenter.onHurt(event),
    onHit: (event) => presenter.onHit(event),
    onKill(event) {
      const victim = others.find(({ id }) => id === event.victim);
      tracker.kill(event, session, victim ? Math.hypot(victim.x - session.player.x, victim.z - session.player.z) : 0);
      presenter.onKill(event);
    },
    onBlast: (event) => presenter.onBlast(event),
  };

  function advance(): void {
    const now = performance.now();
    session.advance((now - advancedAt) / 1000);
    advancedAt = now;
  }

  /** Metade da abertura da mira em pixels da tela, pra cruz mostrar a verdade. */
  function spreadInPixels(): number {
    const half = Math.tan((stage.camera.fov * Math.PI) / 360);
    return (Math.tan(spreadOf(session.combat, session.player)) / half) * (stage.viewport.cssHeight / 2);
  }

  function drawFrame(dt: number): void {
    const { camera } = stage;
    const { combat, player } = session;
    driver.recenter(player, controls.look, controls.lookedAt, dt);
    const lockEnabled = Boolean(touch?.layout.targetLock && targetLockOn && started && combat.health > 0 && !isRiding(player) && player.sitting < 0);
    if (lockEnabled && touch) {
      const mix = (a: number, b: number) => a + (b - a) * session.alpha;
      const eye = {
        x: mix(session.before.x, player.x) + session.correction.x,
        y: mix(session.before.y + heightOf(session.before), player.y + heightOf(player)) - PLAYER.eyeBelowTop + session.correction.y,
        z: mix(session.before.z, player.z) + session.correction.z,
      };
      const cosine = Math.cos(controls.look.pitch);
      const forward = {
        x: -Math.sin(controls.look.yaw) * cosine,
        y: Math.sin(controls.look.pitch),
        z: -Math.cos(controls.look.yaw) * cosine,
      };
      const target = selectTarget(session.world, eye, forward, enemies(), targetId, touch.layout.lockRange);
      targetId = target?.id ?? null;
      touch.setTargetFound(target !== null);
      if (target) {
        const wanted = lookAtTarget(eye, target);
        const turn = Math.atan2(Math.sin(wanted.yaw - controls.look.yaw), Math.cos(wanted.yaw - controls.look.yaw));
        const ease = 1 - Math.exp(-12 * dt);
        controls.look.yaw += turn * ease;
        controls.look.pitch += (wanted.pitch - controls.look.pitch) * ease;
      }
    } else {
      targetId = null;
      touch?.setTargetFound(false);
    }
    const look = { yaw: controls.look.yaw + combat.kickYaw + driver.swing(session.before, player, session.alpha, dt), pitch: controls.look.pitch + combat.kickPitch };
    playerCamera.update(camera, session.before, player, session.alpha, session.correction, look, combat.health <= 0, dt);
    const ride = driver.passengerAt(player, others, session.world);
    if (ride) camera.position.add(ride).sub(feetNow());
    const zoom = combat.zoom > 0 ? currentWeapon(combat).zoom[combat.zoom - 1] : driver.zoomOf(player);
    controls.zoom = zoom;
    const scoped = combat.zoom > 0 && currentWeapon(combat).scope;
    const ease = scoped || combat.zoom === 0 && shownZoom > 2 ? 1 : 1 - Math.exp(-ZOOM_EASE * dt);
    shownZoom += (zoom - shownZoom) * ease;
    aiming += (Number(combat.zoom > 0) - aiming) * (1 - Math.exp(-ZOOM_EASE * dt));
    stage.setZoom(shownZoom);
    stage.viewModel.update(player, combat, controls.look, dt);
    const watched = spectator.update(combat.health <= 0 && waitsRound(), others, session.members, session.selfId, dt);
    if (watched) lookThrough(camera, watched);
    const eye = camera.position.clone();
    const forward = camera.getWorldDirection(camera.position.clone());
    // Com a luneta, a câmera volta pros olhos: de fora não dá pra mirar longe.
    const riding = isRiding(player) && combat.health > 0;
    const leaning = riding && player.out > 0;
    const fallen = combat.health <= 0 && !watched && started;
    const shown = fallen ? 'queda' : leaning ? (viewpoint === 'primeira' || (combat.zoom > 0 && currentWeapon(combat).scope) ? 'primeira' : 'terceira') : watched ? (isRiding(watched) ? 'volante' : 'terceira') : riding && viewpoint !== 'segunda' ? 'volante' : combat.zoom > 0 && currentWeapon(combat).scope ? 'primeira' : viewpoint;
    if (touch) controls.grip = touch.layout.assist && !watched ? aimGrip(session.world, eye, forward, enemies()) : 1;
    controls.selfie = shown === 'segunda';
    stage.viewModel.visible = shown === 'primeira';
    const behind = placeCamera(camera, shown, session.world, aiming, watched?.ride ?? player.ride);
    hud.blind(shown === 'segunda' || shown === 'queda' || shown === 'volante' || stage.viewModel.sighted);
    controls.aim = shown === 'terceira' && !watched ? aimUnderCrosshair(eye) : STRAIGHT;
    const cramped = behind < BODY_ROOM;
    const seen = watched && cramped ? others.filter(({ id }) => id !== watched.id) : others;
    const bodies = shown === 'primeira' || (!watched && cramped) ? seen : [...seen, ownBody()];
    const peeking = shown !== 'primeira' && !watched;
    const own = ownBody();
    driver.update([...others, own], own, session.world, dt);
    race.update(session, [...others, own], dt);
    nextbot.update(session.nextbot, session.strollers, dt);
    audio.setHum(session.map.buzzing === true);
    stage.avatars.update(bodies, session.members, { id: session.selfId, team: ownTeam() }, dt, session.world.spots, peeking && shown !== 'volante' ? outOfSight(eye, forward) : undefined, stage.rides);
    stage.ghosts.update(dt, camera.position);
    footsteps.update(session.map, own, others, (id) => enemies().some((enemy) => enemy.id === id));
    wreck.update(session.world);
    showSnacks();
    stage.arena.update(session.loose, dt, performance.now() / 1000);
    objective.update(session, ownTeam(), holderOf, dt);
    shop.update(ownTeam());
    sitHint.update(session.world, player, combat.health > 0 && !watched);
    stage.pets.update(session.pets, dt, performance.now() / 1000);
    stage.blasts.update(dt);
    wrath.update(session.loose.wrath, placeOf, dt);
    blindness.update(dt, stage.blasts.thickness(camera.position));
    audio.setNight(stage.night);
    stage.effects.update(dt);
    stage.render(true);
  }

  /**
   * Fora dos olhos a câmera vê de outro lugar. A cruz fica parada no meio, e o tiro é que entorta
   * pra acertar o que está debaixo dela.
   */
  function aimUnderCrosshair(eye: Vector3): { yaw: number; pitch: number } {
    const { camera } = stage;
    const way = camera.getWorldDirection(new Vector3());
    // Começa na altura do jogador: o que está entre a câmera e ele não é alvo.
    const start = camera.position.clone().addScaledVector(way, Math.max(0, eye.clone().sub(camera.position).dot(way)));
    const bodies = others.filter((other) => !other.dead).map((other) => ({ ...other, height: other.crouched ? PLAYER.crouchHeight : PLAYER.height }));
    const { distance } = traceShot(session.world, { x: start.x, y: start.y, z: start.z, dx: way.x, dy: way.y, dz: way.z }, AIM_REACH, bodies, { car: session.player.ride });
    const to = start.addScaledVector(way, Math.max(AIM_NEAREST, distance)).sub(eye).normalize();
    const turn = Math.atan2(-to.x, -to.z) - Math.atan2(-way.x, -way.z);
    return { yaw: Math.atan2(Math.sin(turn), Math.cos(turn)), pitch: Math.asin(to.y) - Math.asin(way.y) };
  }

  const enemies = () => others.filter(({ id }) => session.members.find((member) => member.id === id)?.team !== ownTeam());

  /** Inimigos que a câmera de fora mostraria mas os olhos do boneco não alcançam. */
  function outOfSight(eye: Vector3, way: Vector3): Set<number> {
    return new Set(enemies().filter((enemy) => !canSee(session.world, eye, way, enemy)).map(({ id }) => id));
  }

  /** Neste modo quem morre só volta no próximo round. */
  const waitsRound = () => session.match !== null && !respawnsIn(session.match[1]);

  const holderOf = (id: number): Holder | null => (id === session.selfId ? { ...session.player, yaw: controls.look.yaw } : (others.find((other) => other.id === id) ?? null));

  const placeOf = (id: number) => (id === session.selfId ? session.player : (others.find((other) => other.id === id) ?? null));

  /** Some com o que foi comido e toca a mordida no lugar dela. */
  function showSnacks(): void {
    const now = session.snacksTaken;
    stage.snacks.update(now, performance.now() / 1000);
    const eaten = now & ~snacksTaken;
    snacksTaken = now;
    session.map.snacks.forEach(({ at: [x, y, z] }, i) => {
      if (eaten & (1 << i)) audio.play('eat', { at: { x, y, z }, reach: 4 });
    });
  }

  /** Onde os pés estão neste quadro, entre dois ticks. */
  function feetNow(): Vector3 {
    const { before, player, alpha, correction } = session;
    const mix = (axis: 'x' | 'y' | 'z') => before[axis] + (player[axis] - before[axis]) * alpha + correction[axis];
    return new Vector3(mix('x'), mix('y'), mix('z'));
  }

  /** O próprio jogador, como os outros o veem. Só aparece em segunda e terceira pessoa. */
  function ownBody(): RemoteView {
    const { before, player, alpha, combat, selfId } = session;
    const at = driver.passengerAt(player, others, session.world) ?? feetNow();
    return {
      id: selfId,
      x: at.x,
      y: at.y,
      z: at.z,
      yaw: controls.look.yaw,
      pitch: controls.look.pitch,
      speed: Math.hypot(player.vx, player.vz),
      grounded: player.grounded,
      crouched: player.crouched,
      dead: combat.health <= 0,
      sitting: player.sitting,
      heading: before.heading + shortest(player.heading - before.heading) * alpha,
      lean: leanOf(player.out),
      ...unpackGear(packGear(player, combat.reload > 0)),
      weapon: combat.loadout[combat.slot],
    };
  }

  const modeName = () => (session.race ? 'kart' : session.match ? MODES[session.match[1]] : null);
  const self = () => session.members.find((member) => member.id === session.selfId);
  const ownTeam = () => self()?.team ?? 'blue';

  function describeNetwork(): string {
    if (!room || room.isHost) return room ? 'rede: você é o host' : 'rede: sozinho';
    return `ping ${self()?.ping ?? 0} ms${room.relayed ? ' (por servidor intermediário)' : ''}, resposta ${Math.round(session.response ?? 0)} ms`;
  }

  const loop = new FrameLoop((dt) => {
    const begin = performance.now();
    drawnAt = begin;
    advance();
    others = session.others();
    const { player, combat } = session;
    tracker.frame(session, dt);
    if (player.winded) controls.sprint = false;
    controls.holding(combat.slot);
    hud.update(player, combat, spreadInPixels(), dt);
    const dead = new Set(others.filter((other) => other.dead).map((other) => other.id));
    if (combat.health <= 0) dead.add(session.selfId);
    scoreboard.update(controls.scoreboard, session.members, session.selfId, {
      map: session.map.name,
      mode: modeName() ?? 'treino',
      room: room?.code ?? null,
      seconds: (performance.now() - matchStart) / 1000,
      dead,
      money: new Map(session.shop?.[1]),
    });
    if (settings.radar) {
      const team = ownTeam();
      const allies = new Set(session.members.filter((member) => member.team === team).map((member) => member.id));
      const friends = others.filter((other) => allies.has(other.id) && !other.dead).map(({ x, z }) => ({ x, z, kind: 'ally' as const }));
      radar.update(player, controls.look.yaw, [...friends, ...objective.marks(session)]);
    }
    screenClock -= dt;
    if (screenClock <= 0) {
      screenClock = 0.3;
      setScreenPlaying(stage.nearestScreen() < SCREEN_RANGE);
    }
    // Mudar o tamanho apaga a tela: depois do desenho, piscaria um quadro preto.
    if (settings.resolution === 'auto' && autoScale.track(dt * 1000)) stage.setResolution(resolution(), settings.crisp);
    drawFrame(dt);
    presenter.update(combat, spectator.watching ? stage.camera.rotation.y : controls.look.yaw, waitsRound(), spectator.watching);
    matchHud.update(session.match, ownTeam(), session.bomb);
    debug.update(dt, performance.now() - begin, player, stage, describeNetwork());
    if (settings.fps !== 'vsync') stage.markFrame();
  }, () => stage.gpuReady());

  const background = new BackgroundTicker(() => {
    if (performance.now() - drawnAt > STALLED * 1000) advance();
  });

  /** Sozinho, o menu pausa. Numa sala a partida continua por trás dele. */
  function refreshLoop(): void {
    const running = started && (controls.playing || room !== null);
    if (running) {
      if (!room) advancedAt = performance.now();
      loop.start();
    } else {
      loop.stop();
    }
  }

  const solo = (map: GameMap) => map.track ? createSoloRace(map, controls, hooks, wardrobe.character, settings.bots) : createSolo(map, controls, hooks, wardrobe.character, () => settings.bots, navigate);

  function useSession(next: Session): void {
    const changed = session?.map !== next.map || session?.seed !== next.seed;
    session = next;
    advancedAt = performance.now();
    others = [];
    snacksTaken = next.snacksTaken;
    matchStart = performance.now();
    stage.avatars.clear();
    stage.effects.clear();
    feedback.clear();
    blindness.clear();
    wrath.clear();
    matchHud.clear();
    shop.clear();
    race.reset(next);
    next.arm(arsenal.loadout);
    if (changed) stage.setMap(next.map, next.seed);
    radar.setWorld(next.world, next.map.halfSize);
    playerCamera.reset();
    if (started) {
      next.enter();
      audio.enterMatch(next.map.id);
    }
    events.onMap(next.map);
  }

  const roomEvents: RoomEvents = {
    onSession: useSession,
    onMembers: (members) => events.onMembers(members, session.selfId, modeName(), room?.relayed ?? false),
    onChat: (from, text, team) => showChat(from, text, team),
    onProgress: (text) => events.onProgress(text),
    onEnd(reason) {
      closeRoom();
      controls.pause();
      events.onRoomEnd(reason);
    },
  };

  function closeRoom(): void {
    if (!room) return;
    room.close();
    room = null;
    background.setRunning(false);
    chat.clear();
    goHome();
    events.onRoom(null);
  }

  function goHome(): void {
    started = false;
    audio.leaveMatch();
    backToFullscreen = isFullscreen();
    if (!room) useSession(solo(session.map));
    refreshLoop();
    menu.setState('home');
  }

  async function enterRoom(opening: Promise<Room>): Promise<void> {
    room = await opening;
    started = false;
    audio.leaveMatch();
    background.setRunning(true);
    events.onRoom(room);
    events.onMembers(room.session.members, room.session.selfId, modeName(), room.relayed);
    menu.setState('home');
  }

  controls.onPlaying = () => {
    const { playing } = controls;
    if (playing) {
      started = true;
      audio.enterMatch(session.map.id);
      session.enter();
      autoScale.restart();
    } else {
      audio.hush();
      chat.close();
      setScreenPlaying(false);
    }
    refreshLoop();
    if (!playing) tracker.save();
    if (started) menu.setState(playing ? 'closed' : 'paused');
    if (openArsenal && !playing) menu.openPage('arsenal');
    openArsenal = false;
    touch?.reset();
    void keepAwake(playing);
  };
  addEventListener('resize', () => {
    autoScale.reset();
    stage.setResolution(resolution(), settings.crisp);
    if (started && !controls.playing) drawFrame(0);
  });
  document.addEventListener('visibilitychange', () => {
    audio.setPaused(document.hidden);
    if (isTouch && document.hidden) controls.pause();
  });
  addEventListener('beforeunload', (e) => {
    const hosting = room?.isHost && room.session.members.length > 1;
    if (controls.playing || hosting) e.preventDefault();
  });
  addEventListener('pagehide', () => room?.close());

  async function play(): Promise<void> {
    audio.wake();
    audio.play('click', { gain: 0.5 });
    menu.say('');
    const wantsFullscreen = settings.fullscreen || backToFullscreen || isFullscreen();
    if (isTouch) {
      controls.startTouch();
      if (canFullscreen) await setFullscreen(true).catch(() => undefined);
      await holdLandscape();
      return;
    }
    if (!(await lockMouse(canvas))) {
      menu.say('o navegador não liberou o mouse. clique de novo.');
      return;
    }
    backToFullscreen = wantsFullscreen;
    if (!wantsFullscreen || isFullscreen()) return;
    await setFullscreen(true).catch(() => undefined);
    // Alguns sistemas soltam o mouse na troca de tela.
    if (!controls.playing && !(await lockMouse(canvas))) menu.say('clique pra voltar ao jogo.');
  }

  function showChat(from: number, text: string, team: boolean): void {
    chat.add(session.members.find((member) => member.id === from), text, team);
    audio.play('ui_key', { gain: 0.5 });
  }

  chat.onToggle = (open) => {
    touch?.reset();
    controls.setTyping(open);
  };
  chat.onSend = (text, team) => {
    if (room) room.say(text, team);
    else showChat(session.selfId, text, team);
  };
  if (touch) touch.aimStays = () => currentWeapon(session.combat).zoom.length === 1;
  controls.onChat = (team) => chat.open(team);
  controls.onClick = (way) => spectator.next(way);
  arsenal.onChange = (loadout) => {
    session.arm(loadout);
    hotbar.show(loadout);
  };
  hotbar.onChange = (order) => (controls.order = hud.order = order);
  hotbar.onChange(hotbar.order);
  stage.viewModel.wear(wardrobe.character);
  wardrobe.onChange = (character) => {
    stage.viewModel.wear(character);
    session.dress(character);
  };
  controls.onCamera = () => {
    viewpoint = VIEWPOINTS[(VIEWPOINTS.indexOf(viewpoint) + 1) % VIEWPOINTS.length];
  };
  if (touch) touch.onTargetLock = (on) => {
    targetLockOn = on;
    if (!on) targetId = null;
  };
  controls.onDrop = () => session.trade('drop', 0);
  controls.onArsenal = () => {
    if (shop.toggle()) return;
    openArsenal = true;
    controls.pause();
  };
  addEventListener('keydown', (e) => {
    if (controls.isBound('arsenal', e.code) && !e.repeat && started && !controls.playing && menu.page === 'arsenal') void play();
  });

  return {
    loadMap(map) {
      if (room) room.changeMap(map);
      else useSession(solo(map));
    },
    play,
    leave: goHome,
    createRoom: async (map, rules, name, gate) => enterRoom((await network()).hostRoom(map, rules, { name, character: wardrobe.character }, controls, hooks, roomEvents, gate)),
    joinRoom: async (code, name, ticket) => enterRoom((await network()).joinRoom(code, { name, character: wardrobe.character, ticket }, controls, hooks, roomEvents)),
    restartRoom: (map, rules) => room?.restart(map, rules),
    leaveRoom: closeRoom,
    reloadChoices() {
      tracker.reload();
      arsenal.refresh();
      hotbar.refresh();
      wardrobe.refresh();
      touch?.refresh();
      touchForm?.show();
    },
    switchTeam: () => room?.switchTeam(),
    kick: (id) => room?.kick(id),
    setCrosshair: (crosshair) => hud.setCrosshair(crosshair),
    setBindings(bindings) {
      controls.bind(bindings);
      shop.openKey = isTouch ? 'toque no dinheiro:' : keyName(bindings.arsenal[0] ?? 'KeyB');
      showUseKey(isTouch ? 'a mãozinha' : keyName(bindings.use[0] ?? 'KeyE'));
    },
    applySettings() {
      if (settings.antialias !== antialiasAtStart) {
        location.reload();
        return;
      }
      controls.sensitivity = settings.sensitivity;
      audio.volume = settings.volume;
      audio.mix = settings.mix;
      autoScale.reset();
      stage.setResolution(resolution(), settings.crisp);
      stage.setLook(settings);
      stage.setViewDistance(settings.viewDistance >= 170 ? Infinity : settings.viewDistance);
      loop.setLimit(settings.fps);
      hud.apply(settings);
      if (started && !controls.playing) drawFrame(0);
    },
  };
}
