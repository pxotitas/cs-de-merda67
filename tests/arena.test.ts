import { traceShot } from '../src/combat/trace';
import { describe, expect, it } from 'vitest';
import { Arena } from '../src/combat/arena';
import { History } from '../src/combat/history';
import { Referee, type Fighter } from '../src/combat/referee';
import { MAPS } from '../src/map';
import { breakablesOf, isBreakable, stuffAt } from '../src/map/breaks';
import { house } from '../src/map/buildings';
import { weaken } from '../src/map/fragile';
import type { Piece } from '../src/pieces';
import type { GameMap } from '../src/map/types';
import { vila } from '../src/map/vila';
import { createWorld } from '../src/map/world';
import { cleanRules, DEFAULT_RULES, Match, PHASE } from '../src/session/match';
import { createCombat } from '../src/sim/combat';
import { BARREL, COMBAT, TICK, TICK_RATE } from '../src/sim/config';
import { aimRay } from '../src/sim/hitscan';
import { createPlayer, stepPlayer } from '../src/sim/player';
import { IDLE_INPUT } from '../src/sim/types';
import { DEFAULT_LOADOUT, weaponIndex } from '../src/sim/weapons';

const field = (barrels: readonly number[] = []): GameMap => ({
  ...vila,
  pieces: barrels.map((z) => ({ kind: 'barrel', at: [0, 0, z] })),
});

function setup(barrels: readonly number[] = []) {
  const map = field(barrels);
  const world = createWorld(map);
  const arena = new Arena(map, world, new Referee(world));
  const fighter = (id: number, team: 'blue' | 'red', x: number, z: number): Fighter & { body: NonNullable<Fighter['body']> } => ({
    id, team, history: new History(), combat: createCombat(DEFAULT_LOADOUT), shieldUntil: 0, body: { ...createPlayer(x, 0, z), grounded: true },
  });
  let tick = 1;
  const run = (seconds: number, fighters: Fighter[]) => {
    const total = { hits: [] as unknown[], kills: [] as { killer: number; victim: number }[] };
    for (let i = 0; i < seconds * TICK_RATE; i++) {
      const { hits, kills } = arena.step(tick++, fighters);
      total.hits.push(...hits);
      total.kills.push(...kills);
    }
    return total;
  };
  const launch = (owner: Fighter, id: string, yaw: number, pitch: number, power = 1) =>
    arena.launch(owner, { weapon: weaponIndex(id), heavy: false, power, rays: [aimRay(owner.body!.x, 1.6, owner.body!.z, yaw, pitch)] }, tick);
  return { world, arena, fighter, run, launch, now: () => tick };
}

describe('projéteis', () => {
  it('rocket jump: atirar no chão joga pra cima, com pouco dano', () => {
    const { world, fighter, run, launch } = setup();
    const self = fighter(1, 'blue', 0, 0);
    self.body.vy = 6;
    self.body.grounded = false;
    launch(self, 'rojao', 0, -Math.PI / 2 + 0.01);
    run(0.1, [self]);
    expect(self.body.vy).toBeGreaterThan(12);
    expect(self.combat.health).toBeGreaterThan(55);
    let top = 0;
    for (let i = 0; i < 2 / TICK; i++) {
      stepPlayer(self.body, IDLE_INPUT, world, TICK);
      top = Math.max(top, self.body.y);
    }
    expect(top).toBeGreaterThan(4);
  });

  it('foguete na cara mata, e aliado não sente', () => {
    const { fighter, run, launch } = setup();
    const self = fighter(1, 'blue', 0, 0);
    const [enemy, friend] = [fighter(2, 'red', 0, -12), fighter(3, 'blue', 1, -12)];
    launch(self, 'rojao', 0, -0.03);
    expect(run(1, [self, enemy, friend]).kills).toEqual([{ killer: 1, victim: 2, weapon: weaponIndex('rojao'), head: false }]);
    expect(friend.combat.health).toBe(COMBAT.health);
  });

  it('abacate quica no chão antes de explodir', () => {
    const { arena, fighter, run, launch } = setup();
    const self = fighter(1, 'blue', 0, 0);
    launch(self, 'abacate', 0, 0.1);
    run(2, [self]);
    const [[, , , y, z]] = arena.pack().flying;
    expect(y).toBeGreaterThanOrEqual(0);
    expect(z).toBeLessThan(-6);
    run(0.4, [self]);
    expect(arena.pack().flying).toHaveLength(0);
  });

  it('flecha cheia na cabeça mata, e meia puxada não', () => {
    for (const [power, kills] of [[1, 1], [0.4, 0]]) {
      const { fighter, run, launch } = setup();
      launch(fighter(1, 'blue', 0, 0), 'arco', 0, 0.02, power);
      expect(run(1, [fighter(1, 'blue', 0, 0), fighter(2, 'red', 0, -4)]).kills).toHaveLength(kills);
    }
  });

  it('mola joga todo mundo sem machucar', () => {
    const { fighter, run, launch } = setup();
    const self = fighter(1, 'blue', 0, 0);
    launch(self, 'mola', 0, -Math.PI / 2 + 0.01);
    expect(run(0.3, [self]).hits).toHaveLength(0);
    expect(self.body.vy).toBeGreaterThan(8);
  });
});

describe('barris', () => {
  it('tiro quebra, explode em cadeia, abre passagem e volta depois', () => {
    const { world, arena, fighter, run, now } = setup([-5, -7]);
    const shooter = fighter(1, 'blue', 0, 8);
    const victim = fighter(2, 'red', 0, -9);
    const before = world.solid.length;
    const ray = aimRay(0, 0.5, 0, 0, 0);
    arena.strike(1, { weapon: weaponIndex('cabuloso'), heavy: false, power: 1, rays: [ray] }, [{ x: 0, y: 0.5, z: -4.61, surface: 'wall' }], now());
    const { hits } = run(1, [shooter, victim]);
    expect(arena.pack().broken).toEqual([0, 1]);
    expect(world.solid.length).toBe(before - 2);
    expect(hits.length).toBeGreaterThan(0);
    run(BARREL.backTicks / TICK_RATE + 1, [shooter]);
    expect(arena.pack().broken).toEqual([]);
    expect(world.solid.length).toBe(before);
  });
});

describe('caixote e vidro', () => {
  const pieces: Piece[] = [
    { kind: 'fragile', look: 'caixote', at: [0, 0, -4], size: [1, 1, 1] },
    { kind: 'fragile', look: 'vidro', at: [3, 0, -4], size: [2, 2, 0.06] },
  ];
  const shoot = (arena: Arena, x: number) =>
    arena.strike(1, { weapon: weaponIndex('cabuloso'), heavy: false, power: 1, rays: [{ x, y: 0.5, z: 0, dx: 0, dy: 0, dz: -1 }] }, [{ x, y: 0.5, z: x === 0 ? -3.5 : -3.97, surface: 'wall' }], 1);

  it('o vidro quebra com um tiro e o caixote com dois, sem machucar ninguém', () => {
    const map = { ...vila, pieces };
    const world = createWorld(map);
    const arena = new Arena(map, world, new Referee(world));
    shoot(arena, 3);
    shoot(arena, 0);
    expect(arena.step(2, [])).toEqual({ hits: [], kills: [] });
    expect(arena.pack().broken).toEqual([1]);
    shoot(arena, 0);
    arena.step(3, []);
    expect(arena.pack().broken).toEqual([0, 1]);
  });

  it('vaso, cadeira e banco quebram inteiros, e voltam', () => {
    const furniture: Piece[] = [{ kind: 'bench', at: [8, 0, -4] }, { kind: 'pot', at: [0, 0, -4] }, { kind: 'chair', at: [3, 0, -4] }];
    const map = { ...vila, pieces: furniture };
    const world = createWorld(map);
    const before = world.solid.length;
    const arena = new Arena(map, world, new Referee(world));
    for (const x of [0, 3]) {
      const ray = { x, y: 0.6, z: 0, dx: 0, dy: 0, dz: -1 };
      const { end } = traceShot(world, ray, 50, []);
      arena.strike(1, { weapon: weaponIndex('cabuloso'), heavy: false, power: 1, rays: [ray] }, [end], 1);
    }
    arena.step(2, []);
    expect(arena.pack().broken).toEqual([1, 2]);
    expect(world.solid.length).toBe(before - 3);
    arena.step(2 + BARREL.backTicks, []);
    expect(world.solid.length).toBe(before);
  });

  it('o barulho é do material da peça', () => {
    const map = { ...vila, pieces: [{ kind: 'pot', at: [0, 0, 0] }, { kind: 'chair', at: [4, 0, 0] }] satisfies Piece[] };
    expect([stuffAt(map, { x: 0, y: 0.5, z: 0 }), stuffAt(map, { x: 4, y: 0.4, z: 0 })]).toEqual(['barro', 'plástico']);
  });

  it('mesa com comida em cima fica firme, e a vazia quebra', () => {
    const tables: Piece[] = [{ kind: 'table', at: [0, 0, 0] }, { kind: 'table', at: [6, 0, 0] }];
    expect(weaken(tables, [{ kind: 'pão', at: [0, 0.88, 0] }]).map(isBreakable)).toEqual([false, true]);
  });

  it('caixa que segura outra não vira caixote', () => {
    const stack: Piece[] = [{ kind: 'crate', at: [0, 0, 0] }, { kind: 'crate', at: [0, 1, 0], size: 0.8 }, { kind: 'crate', at: [5, 0, 0], size: 1.5 }];
    expect(weaken(stack, []).map(({ kind }) => kind)).toEqual(['crate', 'fragile', 'crate']);
  });
});

describe('partida', () => {
  const rules = { ...DEFAULT_RULES, rounds: 3, minutes: 1 };
  const both = (blue: boolean, red: boolean) => [{ team: 'blue' as const, alive: blue }, { team: 'red' as const, alive: red }];

  it('mata-mata: o tempo acaba, quem matou mais leva, e 2 a 0 encerra', () => {
    const match = new Match(rules);
    let tick = 0;
    const events: string[] = [];
    const run = (seconds: number) => {
      for (let i = 0; i < seconds * TICK_RATE; i++) {
        const event = match.step(++tick, both(true, true));
        if (event) events.push(event);
      }
    };
    match.count('red');
    run(61);
    expect(match.view(tick).slice(0, 7)).toEqual([PHASE.pause, 0, 1, 3, expect.any(Number), 0, 1]);
    run(7);
    expect(events).toEqual(['restart']);
    match.count('red');
    run(60);
    expect(match.view(tick)[0]).toBe(PHASE.over);
    run(9);
    expect(events[1]).toBe('finish');
  });

  it('eliminação: acaba quando um time morre inteiro', () => {
    const match = new Match({ ...rules, mode: 'eliminação' });
    expect(match.respawns).toBe(false);
    match.step(1, both(true, true));
    expect(match.view(1)[0]).toBe(PHASE.playing);
    match.step(2, both(true, false));
    expect(match.view(2).slice(0, 7)).toEqual([PHASE.pause, 1, 1, 3, 6, 1, 0]);
  });

  it('regras tortas viram o padrão', () => {
    expect(cleanRules(null)).toEqual(DEFAULT_RULES);
    expect(cleanRules({ rounds: 999, minutes: -3, mode: 'x' })).toEqual({ ...DEFAULT_RULES, rounds: 24 });
  });
});

describe('janela de casa', () => {
  const home = weaken(house({ at: [0, 0], size: [9, 9], wall: 'plaster', south: 'window', roof: 'flat' }), []);
  const map: GameMap = { ...vila, pieces: home };
  const isPane = (piece: Piece) => piece.kind === 'fragile' && piece.look === 'vidro';

  it('o vidro n\u00e3o fica firme s\u00f3 porque a parede de cima se apoia nele', () => {
    const panes = home.filter(isPane);
    expect(panes).toHaveLength(1);
    expect(panes.every(isBreakable)).toBe(true);
  });

  it('um tiro de fora quebra o vidro da janela', () => {
    const world = createWorld(map);
    const arena = new Arena(map, world, new Referee(world));
    const ray = { x: 0, y: 1.7, z: 8, dx: 0, dy: 0, dz: -1 };
    const { end } = traceShot(world, ray, 50, []);
    expect(end.surface).toBe('wall');
    arena.strike(1, { weapon: weaponIndex('cabuloso'), heavy: false, power: 1, rays: [ray] }, [end], 1);
    arena.step(2, []);
    expect(arena.pack().broken).toEqual([breakablesOf(map).findIndex(isPane)]);
  });

  it('nenhuma janela de vidro dos mapas fica firme', () => {
    for (const each of MAPS) {
      const panes = each.pieces.filter(isPane);
      expect(panes.every(isBreakable), each.name).toBe(true);
    }
  });
});
