import { describe, expect, it } from 'vitest';
import { History } from '../src/combat/history';
import { Referee, type Fighter } from '../src/combat/referee';
import { box } from '../src/pieces/geometry';
import { carrySpeed, createCombat, spreadOf, stepCombat, type CombatState } from '../src/sim/combat';
import { COMBAT, TICK, TICK_RATE } from '../src/sim/config';
import { aimRay, tracePlayer, traceWorld } from '../src/sim/hitscan';
import { createPlayer } from '../src/sim/player';
import { IDLE_INPUT, type PlayerInput } from '../src/sim/types';
import { isSelfServed, cleanLoadout, DEFAULT_LOADOUT, MELEE, weaponIndex, WEAPONS, type Loadout } from '../src/sim/weapons';
import { splitColliders } from '../src/sim/world';

const armed = (primary: string): Loadout => [weaponIndex(primary), ...DEFAULT_LOADOUT.slice(1)] as unknown as Loadout;
const standing = () => ({ ...createPlayer(0, 0, 0), grounded: true });

function hold(c: CombatState, input: Partial<PlayerInput>, seconds: number): number {
  let shots = 0;
  for (let i = 0; i < Math.round(seconds / TICK); i++) if (stepCombat(c, standing(), { ...IDLE_INPUT, ...input }, 0)) shots++;
  return shots;
}

describe('arsenal', () => {
  it('tem armas pros cinco lugares, com nomes diferentes', () => {
    const inSlot = (slot: number) => WEAPONS.filter((w) => w.slot === slot && w.kind !== 'cenário').length;
    expect([0, 1, 2, 3, 4].map(inSlot)).toEqual([44, 9, 21, 8, 13]);
    expect(new Set(WEAPONS.map((w) => w.id)).size).toBe(WEAPONS.length);
  });

  it('recusa arma no lugar errado', () => {
    expect(cleanLoadout([weaponIndex('peixeira'), 99, 'x', weaponIndex('marmita'), weaponIndex('barril')])).toEqual(DEFAULT_LOADOUT);
    expect(cleanLoadout(armed('vespa'))).toEqual(armed('vespa'));
    expect(cleanLoadout(null)).toEqual(DEFAULT_LOADOUT);
  });

  it.each(WEAPONS.map((w, i) => [w.name, i] as const).filter(([, i]) => !WEAPONS[i].charge && !isSelfServed(WEAPONS[i]) && WEAPONS[i].kind !== 'cenário'))('%s atira no ritmo certo', (_, index) => {
    const weapon = WEAPONS[index];
    const loadout = DEFAULT_LOADOUT.map((old, slot) => (slot === weapon.slot ? index : old)) as unknown as Loadout;
    const c = createCombat(loadout);
    hold(c, { slot: weapon.slot + 1 }, weapon.draw + 0.1);
    let shots = 0;
    for (let i = 0; i < TICK_RATE; i++) shots += hold(c, { fire: weapon.auto || i % 2 === 0 }, TICK);
    const perSecond = Math.floor(weapon.rpm / 60);
    // Rajada curta esquenta antes de acabar o segundo.
    const pace = weapon.burst > 0 && weapon.burst < perSecond ? Math.floor(weapon.burst / (((weapon.burst - 1) * 60) / weapon.rpm + weapon.rest)) : perSecond;
    const limit = weapon.slot > MELEE ? weapon.mag + weapon.reserve : weapon.mag || Infinity;
    expect(shots).toBeGreaterThanOrEqual(Math.min(weapon.mag || limit, pace * 0.85));
    expect(shots).toBeLessThanOrEqual(Math.min(limit, Math.ceil(weapon.rpm / 60) + 1));
  });
});

describe('gatilho', () => {
  it('recarrega sozinha quando esvazia, e a reserva acaba', () => {
    const c = createCombat(armed('cabuloso'));
    const total = hold(c, { fire: true }, 60);
    expect(total).toBe(30 + 90);
    expect(c.ammo[0] + c.reserve[0]).toBe(0);
  });

  it.each(['cabuloso', 'quatro-queijos', 'pao-duro', 'zarolho', 'vespa', 'costureira', 'tijolao'])('%s sobe enquanto atira e esquenta no fim da rajada', (id) => {
    const weapon = WEAPONS[weaponIndex(id)];
    const c = createCombat(armed(id));
    hold(c, {}, 1);
    const rhythm = 60 / weapon.rpm;
    hold(c, { fire: true }, rhythm * 2);
    const early = c.kickPitch;
    hold(c, { fire: true }, rhythm * (weapon.burst - 3));
    expect(c.kickPitch).toBeGreaterThan(early * 1.5);
    while (c.spray > 0) hold(c, { fire: true }, TICK);
    expect(hold(c, { fire: true }, weapon.rest - TICK * 2)).toBe(0);
    expect(hold(c, { fire: true }, rhythm + TICK * 2)).toBeGreaterThan(0);
  });

  it('atirar de pouquinho não esquenta', () => {
    const c = createCombat(armed('cabuloso'));
    hold(c, {}, 1);
    for (let i = 0; i < 6; i++) {
      expect(hold(c, { fire: true }, 0.3)).toBe(3);
      hold(c, {}, 0.4);
    }
  });

  it('faca descansa entre os golpes, e trocar de arma não pula o descanso', () => {
    const c = createCombat(DEFAULT_LOADOUT);
    hold(c, { slot: 3 }, TICK);
    hold(c, {}, 1);
    expect(hold(c, { fire: true }, 0.5)).toBe(1);
    hold(c, { slot: 1 }, TICK);
    hold(c, { slot: 3 }, TICK);
    expect(hold(c, { fire: true }, 0.1)).toBe(0);
    expect(hold(c, { fire: true }, 0.6)).toBe(1);
  });

  it('semiautomática precisa soltar o botão', () => {
    const c = createCombat(DEFAULT_LOADOUT);
    hold(c, { slot: 2 }, 1);
    expect(hold(c, { fire: true }, 1)).toBe(1);
  });

  it('trocar de arma cancela a recarga', () => {
    const c = createCombat(armed('cabuloso'));
    hold(c, { fire: true }, 1.5);
    hold(c, { reload: true }, 0.5);
    expect(c.reload).toBeGreaterThan(0);
    hold(c, { slot: 2 }, 0.1);
    hold(c, { slot: 1 }, 3);
    expect(c.ammo[0]).toBeLessThan(30);
  });

  it('luneta: passa pelas aproximações e deixa a sniper certeira', () => {
    const c = createCombat(armed('aposentadoria'));
    hold(c, {}, 1.2);
    const loose = spreadOf(c, standing());
    const seen = [1, 2, 3].map(() => {
      hold(c, { alt: true }, TICK);
      hold(c, {}, TICK);
      return c.zoom;
    });
    expect(seen).toEqual([1, 2, 0]);
    hold(c, { alt: true }, TICK);
    expect(spreadOf(c, standing())).toBeLessThan(loose / 5);
  });

  it('correndo e no ar a mira abre, agachado fecha', () => {
    const c = createCombat(armed('cabuloso'));
    const still = spreadOf(c, standing());
    expect(spreadOf(c, { ...standing(), vx: 4.5 })).toBeGreaterThan(still * 3);
    expect(spreadOf(c, { ...standing(), grounded: false })).toBeGreaterThan(still * 3);
    expect(spreadOf(c, { ...standing(), crouched: true })).toBeLessThan(still);
  });
});

describe('mirar e puxar', () => {
  it('segurar pra mirar fecha a mira e pesa no passo', () => {
    const c = createCombat(armed('cabuloso'));
    hold(c, {}, 1);
    const [loose, fast] = [spreadOf(c, standing()), carrySpeed(c)];
    hold(c, { alt: true }, TICK);
    expect(c.zoom).toBe(1);
    expect(spreadOf(c, standing())).toBeLessThan(loose);
    expect(carrySpeed(c)).toBeLessThan(fast);
    hold(c, {}, TICK);
    expect(c.zoom).toBe(0);
  });

  it('o arco atira ao soltar, mais forte quanto mais puxado', () => {
    const c = createCombat(armed('arco'));
    hold(c, {}, 1);
    expect(hold(c, { fire: true }, 0.45)).toBe(0);
    expect(stepCombat(c, standing(), IDLE_INPUT, 0)?.power).toBeCloseTo(0.5);
  });

  it('a marmita cura, acaba e volta pra arma principal', () => {
    const c = createCombat(DEFAULT_LOADOUT);
    c.health = 20;
    hold(c, { slot: 5 }, 1);
    hold(c, { fire: true }, TICK);
    expect(c.health).toBe(80);
    hold(c, {}, 1);
    expect(c.slot).toBe(0);
    hold(c, { slot: 5 }, TICK);
    expect(c.slot).toBe(0);
  });
});

describe('raio', () => {
  const north = aimRay(0, 1.6, 0, 0, 0);

  it('para na parede, e passa por cima do muro baixo', () => {
    const world = splitColliders([box(4, 1, 0.2, 0, 0, -3), box(4, 3, 0.2, 0, 0, -8)]);
    expect(traceWorld(world, north, 100)).toBeCloseTo(7.9);
    expect(traceWorld(world, aimRay(0, 1.6, 0, Math.PI, 0), 100)).toBe(100);
  });

  it('rampa: acerta a inclinação, não a caixa em volta dela', () => {
    const world = splitColliders([{ minX: -2, maxX: 2, minY: 0, maxY: 2, minZ: -6, maxZ: -2, uphill: 'north' }]);
    expect(traceWorld(world, aimRay(0, 1, 0, 0, 0), 100)).toBeCloseTo(4);
    expect(traceWorld(world, aimRay(0, 2.5, 0, 0, 0), 100)).toBe(100);
  });

  it('separa cabeça, peito e perna', () => {
    const target = { x: 0, y: 0, z: -10 };
    const at = (y: number) => tracePlayer(aimRay(0, y, 0, 0, 0), target, 1.8)?.part;
    expect([at(1.65), at(1.1), at(0.4), at(1.9)]).toEqual(['head', 'chest', 'legs', undefined]);
    expect(tracePlayer(aimRay(0, 1.15, 0, 0, 0), target, 1.3)?.part).toBe('head');
  });
});

describe('juiz', () => {
  function duel(primary: string, distance: number, part: 'head' | 'chest') {
    const fighter = (id: number, team: 'blue' | 'red', z: number): Fighter => {
      const history = new History();
      history.record(100, { ...createPlayer(0, 0, z), grounded: true });
      return { id, team, history, combat: createCombat(armed(primary)), shieldUntil: 0 };
    };
    const shooter = fighter(1, 'blue', 0);
    const victim = fighter(2, 'red', -distance);
    const shoot = (world = splitColliders([])) => {
      const height = part === 'head' ? 1.63 : 1.2;
      const rays = Array.from({ length: WEAPONS[weaponIndex(primary)].pellets }, () => aimRay(0, height, 0, 0, 0));
      return new Referee(world).judge(shooter, { weapon: weaponIndex(primary), heavy: false, rays, power: 1 }, 100, 100, [shooter, victim]);
    };
    return { shooter, victim, shoot };
  }

  it.each(WEAPONS.filter(({ kind }) => kind === 'fuzil').map(({ id }) => id))('%s não mata com um tiro na cabeça, só com dois', (id) => {
    const { shoot } = duel(id, 2, 'head');
    expect([1, 2].map(() => shoot().kills.length)).toEqual([0, 1]);
  });

  it('cabuloso mata com quatro no peito de perto e cinco de longe', () => {
    const close = duel('cabuloso', 2, 'chest');
    expect([1, 2, 3, 4].map(() => close.shoot().kills.length)).toEqual([0, 0, 0, 1]);
    const far = duel('cabuloso', 30, 'chest');
    expect([1, 2, 3, 4, 5].map(() => far.shoot().kills.length)).toEqual([0, 0, 0, 0, 1]);
  });

  it('a sniper pesada resolve no peito, a leve não', () => {
    expect(duel('aposentadoria', 60, 'chest').shoot().kills).toHaveLength(1);
    expect(duel('dedo-duro', 60, 'chest').shoot().kills).toHaveLength(0);
  });

  it('escopeta some com a distância', () => {
    const near = duel('sai-da-frente', 3, 'chest').shoot().hits[0].damage;
    const far = duel('sai-da-frente', 35, 'chest').shoot().hits[0].damage;
    expect(near).toBe(COMBAT.health);
    expect(far).toBeLessThan(45);
  });

  it('parede protege, aliado e recém-nascido não levam dano', () => {
    const wall = splitColliders([box(4, 3, 0.2, 0, 0, -5)]);
    expect(duel('cabuloso', 10, 'head').shoot(wall).hits).toHaveLength(0);
    const shielded = duel('cabuloso', 10, 'head');
    shielded.victim.shieldUntil = 200;
    expect(shielded.shoot().hits).toHaveLength(0);
    const friend = duel('cabuloso', 10, 'head');
    friend.victim.team = 'blue';
    expect(friend.shoot().hits).toHaveLength(0);
  });

  it('volta no tempo pra conferir, mas só até o limite', () => {
    const history = new History();
    for (let tick = 0; tick <= 59; tick++) history.record(tick, { ...createPlayer(tick * 0.1, 0, -10), grounded: true });
    expect(history.at(50.5)?.x).toBeCloseTo(5.05);
    expect(history.at(999)?.x).toBeCloseTo(5.9);
    const shooter: Fighter = { id: 1, team: 'blue', history, combat: createCombat(DEFAULT_LOADOUT), shieldUntil: 0 };
    const victim: Fighter = { ...shooter, id: 2, team: 'red', combat: createCombat(DEFAULT_LOADOUT) };
    const shot = { weapon: weaponIndex('cabuloso'), heavy: false, rays: [aimRay(0, 1.2, 0, 0, 0)], power: 1 };
    expect(new Referee(splitColliders([])).judge(shooter, shot, 0, 59, [victim]).hits).toHaveLength(0);
  });
});
