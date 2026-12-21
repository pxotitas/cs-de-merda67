import { describe, expect, it } from 'vitest';
import { aimGrip } from '../src/input/aimGrip';
import { Controls } from '../src/input/controls';
import { readStick } from '../src/input/stick';
import { lookAtTarget, selectTarget } from '../src/input/targetLock';
import { cleanLayout, DEFAULT_LAYOUT, placeButton, TOUCH_BUTTON_NAMES } from '../src/input/touchLayout';
import { box } from '../src/pieces/geometry';
import { splitColliders } from '../src/sim/world';

describe('alavanca', () => {
  it('parada no meio não anda', () => {
    expect(readStick(0.1, 0.1)).toEqual({ held: [], sprint: false });
  });

  it('pouco anda em silêncio, no meio anda, além da borda corre', () => {
    expect(readStick(0, -0.4)).toEqual({ held: ['forward', 'walk'], sprint: false });
    expect(readStick(0, -0.9)).toEqual({ held: ['forward'], sprint: false });
    expect(readStick(0, -1.3)).toEqual({ held: ['forward'], sprint: true });
  });

  it('diagonal segura as duas, e de costas não corre', () => {
    expect(readStick(0.7, -0.7).held).toEqual(['forward', 'right']);
    expect(readStick(0, 1.4)).toEqual({ held: ['back'], sprint: false });
  });
});

describe('lugar dos botões', () => {
  it('nada sai de um celular pequeno nem com os botões no tamanho máximo', () => {
    for (const name of TOUCH_BUTTON_NAMES) {
      const { right, bottom, side } = placeButton(name, { ...DEFAULT_LAYOUT, scale: 1.6, moved: { fire: [2000, 2000] } }, 640, 320);
      expect(right - side / 2).toBeGreaterThanOrEqual(0);
      expect(bottom + side / 2).toBeLessThanOrEqual(320);
      expect(right + side / 2).toBeLessThanOrEqual(640);
    }
  });

  it('lixo salvo volta pro padrão', () => {
    expect(cleanLayout('oi')).toEqual(DEFAULT_LAYOUT);
    expect(cleanLayout({ scale: 99, sensitivity: 'x', moved: { fire: [1], jump: [30, 40], nada: [1, 2] } })).toEqual({ ...DEFAULT_LAYOUT, scale: 1.6, moved: { jump: [30, 40] } });
  });

  it('limita alcance e opacidade e respeita target lock desligado', () => {
    expect(cleanLayout({ opacity: 2, lockRange: 4, targetLock: false })).toEqual({ ...DEFAULT_LAYOUT, opacity: 1, lockRange: 10, targetLock: false });
  });
});

describe('sensibilidade do toque', () => {
  it('combina a sensibilidade geral com o ajuste extra do toque', () => {
    const yawAfterDrag = (sensitivity: number, touchSensitivity: number) => {
      const controls = Object.create(Controls.prototype) as Controls;
      Object.assign(controls, {
        look: { yaw: 0, pitch: 0 },
        lookedAt: 0,
        sensitivity,
        touchSensitivity,
        grip: 1,
        zoom: 1,
        selfie: false,
      });
      controls.drag(100, 0);
      return controls.look.yaw;
    };

    expect(yawAfterDrag(2, 1)).toBeCloseTo(yawAfterDrag(1, 1) * 2);
    expect(yawAfterDrag(1, 2)).toBeCloseTo(yawAfterDrag(1, 1) * 2);
  });
});

describe('ajuda de mira do toque', () => {
  const eye = { x: 0, y: 1.62, z: 0 };
  const ahead = { x: 0, y: 0, z: -1 };
  const enemy = { x: 0.3, y: 0, z: -10, crouched: false, dead: false };
  const open = splitColliders([]);

  it('freia só em cima de um inimigo vivo e à vista', () => {
    expect(aimGrip(open, eye, ahead, [enemy])).toBeLessThan(1);
    expect(aimGrip(open, eye, ahead, [{ ...enemy, x: 3 }])).toBe(1);
    expect(aimGrip(open, eye, ahead, [{ ...enemy, dead: true }])).toBe(1);
    expect(aimGrip(open, eye, ahead, [{ ...enemy, z: 10 }])).toBe(1);
  });

  it('não entrega quem está atrás da parede', () => {
    expect(aimGrip(splitColliders([box(4, 3, 0.5, 0, 0, -3)]), eye, ahead, [enemy])).toBe(1);
  });
});

describe('trava de alvo', () => {
  const eye = { x: 0, y: 1.62, z: 0 };
  const forward = { x: 0, y: 0, z: -1 };
  const open = splitColliders([]);
  const enemy = { id: 1, x: 0.3, y: 0, z: -10, crouched: false, dead: false };

  it('escolhe o inimigo visível mais perto do centro da mira', () => {
    expect(selectTarget(open, eye, forward, [{ ...enemy, id: 2, x: 3 }, enemy], null, 45)?.id).toBe(1);
  });

  it('mantém o alvo atual e troca quando ele morre ou some', () => {
    expect(selectTarget(open, eye, forward, [enemy, { ...enemy, id: 2, x: 0.1 }], 1, 45)?.id).toBe(1);
    expect(selectTarget(open, eye, forward, [{ ...enemy, dead: true }, { ...enemy, id: 2 }], 1, 45)?.id).toBe(2);
  });

  it('não seleciona inimigo longe, fora do cone ou atrás da parede', () => {
    expect(selectTarget(open, eye, forward, [{ ...enemy, z: -60 }], null, 45)).toBeNull();
    expect(selectTarget(open, eye, forward, [{ ...enemy, x: 9 }], null, 45)).toBeNull();
    const wall = splitColliders([box(4, 3, 0.5, 0, 0, -3)]);
    expect(selectTarget(wall, eye, forward, [enemy], null, 45)).toBeNull();
  });

  it('calcula yaw e pitch até o centro do alvo', () => {
    expect(lookAtTarget(eye, enemy).yaw).toBeCloseTo(-Math.atan2(0.3, 10));
    expect(lookAtTarget(eye, enemy).pitch).toBeCloseTo(Math.atan2(-0.72, Math.hypot(0.3, 10)));
  });
});
