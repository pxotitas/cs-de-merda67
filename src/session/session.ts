import type { CombatHooks } from '../combat/events';
import type { GameMap } from '../map/types';
import type { Deal } from './casual';
import type { RemoteView } from '../net/interpolation';
import type { Command, Member, Snapshot } from '../net/protocol';
import type { CombatState } from '../sim/combat';
import type { PlayerState, World } from '../sim/types';
import type { Loadout } from '../sim/weapons';

/** De onde vêm as teclas do jogador daqui. */
export interface LocalInput {
  read(): Omit<Command, 'seq'>;
}

/** O que está solto no mapa agora. */
export type LooseThings = Pick<Snapshot, 'flying' | 'broken' | 'knocks' | 'drops' | 'wrath'>;

/** Avisos pra quem desenha e toca som. */
export interface SessionHooks extends CombatHooks {
  /** O jogador daqui nasceu em outro lugar, olhando pra yaw. */
  onRespawn(yaw: number): void;
  onStep(before: PlayerState, now: PlayerState): void;
}

/**
 * Uma partida em andamento, vista deste computador. Jogar sozinho é ser host
 * de uma sala vazia, então só existem dois tipos: HostSession e ClientSession.
 */
export interface Session {
  /** Do aperto da tecla até o host responder, em milissegundos. Só o convidado tem. */
  readonly response?: number;
  readonly map: GameMap;
  readonly world: World;
  readonly seed: number;
  readonly selfId: number;
  readonly members: readonly Member[];
  /** Estado do jogador daqui no tick atual e no anterior. */
  readonly player: PlayerState;
  readonly before: PlayerState;
  readonly combat: CombatState;
  /** Um bit por comida do mapa que já foi comida. */
  readonly snacksTaken: number;
  readonly loose: LooseThings;
  /** Rounds e tempo, ou null no treino. */
  readonly match: Snapshot['match'];
  /** A bombona do modo casual, como o time daqui pode ver. */
  readonly bomb: Snapshot['bomb'];
  /** Dinheiro e loja, só no casual. */
  readonly shop: Snapshot['shop'];
  /** Armas largadas no chão. */
  readonly guns: Snapshot['guns'];
  /** As duas do rouba-bandeira. */
  readonly flags: Snapshot['flags'];
  readonly pets: Snapshot['pets'];
  /** Voltas, colocação e itens do modo kart. */
  readonly race: Snapshot['race'];
  readonly nextbot: Snapshot['nextbot'];
  /** As imagens que passeiam, nos mapas que têm ronda. */
  readonly strollers: Snapshot['strollers'];
  /** Quanto do próximo tick já passou (0 a 1). */
  readonly alpha: number;
  /** Sobra de correção do host, que some aos poucos pra câmera não pular. */
  readonly correction: { x: number; y: number; z: number };
  /** O jogador saiu do menu e entrou no mapa. */
  enter(): void;
  /** Escolhe as armas. Vale na hora ou no próximo respawn, quem decide é o host. */
  arm(loadout: Loadout): void;
  /** Compra, devolve ou larga a arma da mão. Quem decide se vale é o host. */
  trade(deal: Deal, item: number): void;
  /** Troca o personagem. */
  dress(character: number): void;
  advance(dt: number): void;
  others(): RemoteView[];
}
