import { DirectionalLight, Group, HemisphereLight, Mesh, PerspectiveCamera, Scene, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Atmosphere } from '../map/types';
import { chamferBox, lathe, projectUv } from '../pieces/geometry';
import type { PlayerState } from '../sim/types';
import type { Materials, SolidMaterial } from './materials';
import { paint } from './paint';

const PIXELS = 7;

/** Braço direito apontando pra frente (-z), com o pulso na origem. */
function armParts(): [SolidMaterial, BufferGeometry[]][] {
  const tube = (profile: readonly (readonly [number, number])[]) => lathe(profile, 7).rotateX(Math.PI / 2);
  const finger = (x: number, length: number) => [
    chamferBox(0.021, 0.024, length, 0.006).translate(x, 0.012, -0.1 - length / 2),
    chamferBox(0.02, 0.022, 0.034, 0.006).rotateX(0.9).translate(x, -0.006, -0.112 - length),
  ];
  const bases = [-0.036, -0.012, 0.012, 0.036].flatMap((x, i) => finger(x, [0.034, 0.042, 0.04, 0.03][i]));
  return [
    ['camo', [tube([[0.062, 0.1], [0.072, 0.3], [0.085, 0.62]]), tube([[0.068, 0.085], [0.068, 0.125]])]],
    ['skin', [tube([[0.036, 0.03], [0.044, 0.12]]), ...bases]],
    [
      'glove',
      [
        tube([[0.042, 0], [0.044, 0.05]]),
        chamferBox(0.1, 0.048, 0.11, 0.015).translate(0, -0.012, -0.05),
        chamferBox(0.09, 0.016, 0.03, 0.006).translate(0, 0.034, -0.088),
        chamferBox(0.028, 0.03, 0.07, 0.009).rotateY(0.55).translate(-0.066, -0.012, -0.07),
      ],
    ],
  ];
}

function createArm(materials: Materials): Group {
  const arm = new Group();
  for (const [name, geometries] of armParts()) {
    for (const geometry of geometries) {
      geometry.computeVertexNormals();
      projectUv(geometry, PIXELS);
      paint(geometry, 1, null);
    }
    arm.add(new Mesh(mergeGeometries(geometries), materials.get(name)));
  }
  return arm;
}

/** Braços em primeira pessoa, numa cena própria pra nunca atravessarem a parede. */
export class Arms {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(56, 1, 0.01, 5);
  private readonly sun = new DirectionalLight();
  private readonly ambient = new HemisphereLight();
  private readonly right: Group;
  private readonly left: Group;
  private stride = 0;
  private run = 0;
  private air = 0;
  private sway = { x: 0, y: 0 };
  private lastLook = { yaw: 0, pitch: 0 };

  constructor(materials: Materials) {
    this.right = createArm(materials);
    this.left = createArm(materials);
    this.left.scale.x = -1;
    this.sun.position.set(1, 2.2, 1.4);
    this.scene.add(this.right, this.left, this.sun, this.ambient);
  }

  setAtmosphere({ sun, sunPower, ambient, bounce }: Atmosphere): void {
    this.sun.color.set(sun);
    this.sun.intensity = sunPower * 0.75;
    this.ambient.color.set(ambient);
    this.ambient.groundColor.set(bounce);
    this.ambient.intensity = 1.9;
  }

  update(player: PlayerState, look: { yaw: number; pitch: number }, dt: number): void {
    const ease = (speed: number) => 1 - Math.exp(-speed * dt);
    const speed = Math.hypot(player.vx, player.vz);
    const pace = player.grounded ? Math.min(1, speed / 5.6) : 0;
    this.run += (pace - this.run) * ease(9);
    this.air += (Number(!player.grounded) - this.air) * ease(8);
    this.stride += Math.min(speed, 8) * dt * 1.9;

    const clamp = (value: number) => Math.max(-0.05, Math.min(0.05, value));
    this.sway.x += (clamp((look.yaw - this.lastLook.yaw) * 0.5) - this.sway.x) * ease(12);
    this.sway.y += (clamp((look.pitch - this.lastLook.pitch) * -0.5) - this.sway.y) * ease(12);
    this.lastLook = { ...look };

    const breath = Math.sin(performance.now() * 0.0016) * 0.004;
    const swing = Math.sin(this.stride) * this.run;
    const bounce = Math.abs(Math.cos(this.stride)) * this.run * 0.018;
    this.pose(this.right, 1, swing, breath - bounce);
    this.pose(this.left, -1, -swing, breath - bounce);
  }

  private pose(arm: Group, side: number, swing: number, lift: number): void {
    arm.position.set(
      side * (0.19 + this.air * 0.05) + this.sway.x,
      -0.2 + swing * 0.028 + this.air * 0.045 + lift + this.sway.y,
      -0.52 + swing * -0.075 + this.air * 0.05,
    );
    arm.rotation.set(0.3 + swing * 0.2 + this.air * 0.3, side * 0.3, side * (0.25 + this.air * 0.25));
  }
}
