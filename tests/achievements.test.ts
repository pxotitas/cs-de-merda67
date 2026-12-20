import { describe, expect, it } from 'vitest';
import { squareOf, isPhoto } from '../src/account/photo';
import { ACHIEVEMENTS, type Achievement } from '../src/achievements/list';
import { mergeProgress, readProgress, unlocked } from '../src/achievements/progress';
import { Tracker } from '../src/achievements/tracker';
import type { Session } from '../src/session/session';
import { CHARACTERS } from '../src/sim/characters';
import { createCombat } from '../src/sim/combat';
import { createPlayer } from '../src/sim/player';
import { DEFAULT_LOADOUT, WEAPONS, weaponIndex } from '../src/sim/weapons';

const session = () => ({ map: { id: 'favela' }, player: { ...createPlayer(0, 0, 0), grounded: true }, combat: createCombat(DEFAULT_LOADOUT), match: null, race: null, selfId: 0, members: [{ id: 0, team: 'blue' }] }) as unknown as Session;
const started = () => {
  const won: string[] = [];
  return { won, tracker: new Tracker((one: Achievement) => won.push(one.id)), game: session() };
};

describe('conquistas', () => {
  it('cada uma tem id próprio que o banco aceita, e figura que existe', () => {
    const ids = ACHIEVEMENTS.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.join(',').length).toBeLessThan(2000);
    for (const { id, icon, goal } of ACHIEVEMENTS) {
      expect(id).toMatch(/^[a-z0-9-]{1,24}$/);
      expect(goal).toBeGreaterThan(0);
      if ('weapon' in icon) expect(WEAPONS.some((weapon) => weapon.id === icon.weapon), icon.weapon).toBe(true);
      else expect(CHARACTERS[icon.character]).toBeDefined();
    }
  });

  it('a primeira morte conta uma vez só, e a própria não vale', () => {
    const { won, tracker, game } = started();
    const kill = { killer: 0, victim: 1, weapon: 0, head: false };
    tracker.kill({ killer: 1, victim: 0, weapon: 0, head: false }, game, 0);
    expect(won).toEqual([]);
    tracker.kill(kill, game, 5);
    tracker.kill(kill, game, 5);
    expect(won).toEqual(['primeira']);
  });

  it('cinco seguidas, e morrer zera a conta', () => {
    const { won, tracker, game } = started();
    const kill = { killer: 0, victim: 1, weapon: 0, head: false };
    for (let i = 0; i < 4; i++) tracker.kill(kill, game, 5);
    tracker.kill({ ...kill, killer: 1, victim: 0 }, game, 5);
    for (let i = 0; i < 4; i++) tracker.kill(kill, game, 5);
    expect(won).not.toContain('cinco');
    tracker.kill(kill, game, 5);
    expect(won).toContain('cinco');
  });

  it('atropelar é uma coisa, atirar da janela é outra', () => {
    const { won, tracker, game } = started();
    Object.assign(game.player, { ride: 0, out: 20 });
    tracker.kill({ killer: 0, victim: 1, weapon: weaponIndex('atropelo'), head: false }, game, 1);
    expect(won).toContain('carteira');
    for (let i = 0; i < 10; i++) tracker.kill({ killer: 0, victim: 1, weapon: 0, head: false }, game, 9);
    expect(won).toContain('janela');
  });

  it('progresso estragado vira zero, e juntar dois fica com o maior', () => {
    expect(unlocked(readProgress('{oi'))).toEqual([]);
    expect(readProgress('{"counts":{"kills":"muitas","heads":-3},"seen":{"guns":[1,null]}}')).toEqual(readProgress(null));
    const a = readProgress('{"counts":{"kills":100},"seen":{"maps":["vila"]}}');
    const b = readProgress('{"counts":{"kills":3,"heads":25},"seen":{"maps":["neve"]}}');
    expect(unlocked(mergeProgress(a, b))).toEqual(['primeira', 'cem', 'testa']);
    expect(mergeProgress(a, b).seen.maps).toEqual(['vila', 'neve']);
  });
});

describe('foto do perfil', () => {
  it('corta o quadrado do meio', () => {
    expect(squareOf(400, 200)).toEqual({ x: 100, y: 0, side: 200 });
    expect(squareOf(200, 260)).toEqual({ x: 0, y: 30, side: 200 });
  });

  it('só aceita imagem embutida', () => {
    expect(isPhoto('data:image/webp;base64,UklGRg==')).toBe(true);
    for (const bad of ['https://exemplo.com/a.png', 'data:image/svg+xml;base64,PHN2Zz4=', 'data:text/html;base64,AAAA', 'data:image/webp;base64,<b>', null]) expect(isPhoto(bad)).toBe(false);
    expect(isPhoto(`data:image/webp;base64,${'A'.repeat(20_000)}`)).toBe(false);
  });
});
