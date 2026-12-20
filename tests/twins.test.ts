import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import type { RemoteView } from '../src/net/interpolation';
import { AvatarRig } from '../src/render/avatarRig';
import { createBlockMaterial, type Lighting } from '../src/render/blockMaterial';
import { ViewModel } from '../src/render/viewModel';
import { WEAPONS } from '../src/sim/weapons';

const weaponAt = (id: string) => WEAPONS.findIndex((weapon) => weapon.id === id);
const view = (weapon: number) => ({ id: 1, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, speed: 0, grounded: true, crouched: false, dead: false, sitting: -1, reloading: false, weapon }) as unknown as RemoteView;

describe('armas em par', () => {
  it.each(['gemeas', 'duas-caras'])('%s: em terceira pessoa as mãos se revezam', (id) => {
    const rig = new AvatarRig();
    const weapon = weaponAt(id);
    rig.update(view(weapon), 0, 1 / 60);
    const rest = [rig.weapon.rotation.x, rig.offWeapon.rotation.x];
    const acted = Array.from({ length: 4 }, () => {
      const left = rig.fire();
      rig.update(view(weapon), 0, 1 / 60);
      const moved = [rig.weapon, rig.offWeapon].map((hand, i) => Math.abs(hand.rotation.x - rest[i]) > 0.05);
      for (let i = 0; i < 60; i++) rig.update(view(weapon), 0, 1 / 60);
      return [left, ...moved];
    });
    const right = [false, true, false];
    const left = [true, false, true];
    expect(acted).toEqual([right, left, right, left]);
  });

  it('as duas mãos seguram em lados diferentes', () => {
    const rig = new AvatarRig();
    rig.update(view(weaponAt('gemeas')), 0, 1 / 60);
    const x = (hand: { getWorldPosition: (to: Vector3) => Vector3 }) => hand.getWorldPosition(new Vector3()).x;
    expect(x(rig.weapon)).toBeGreaterThan(0.2);
    expect(x(rig.offWeapon)).toBeLessThan(-0.2);
  });

  it('arma de uma mão só usa sempre a direita', () => {
    const rig = new AvatarRig();
    rig.update(view(0), 0, 1 / 60);
    expect([rig.fire(), rig.fire()]).toEqual([false, false]);
  });

  it('em primeira pessoa também', () => {
    const material = createBlockMaterial({} as Lighting, {});
    const hands = new ViewModel(material, material);
    const weapon = weaponAt('gemeas');
    expect([1, 2, 3, 4].map(() => hands.fire(weapon))).toEqual([1, -1, 1, -1]);
    expect([1, 2].map(() => hands.fire(weaponAt('chinelo')))).toEqual([1, 1]);
  });
});
