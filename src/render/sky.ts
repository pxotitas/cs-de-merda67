import {
  BackSide,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  ShaderMaterial,
  SphereGeometry,
  type Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Atmosphere } from '../map/types';
import { chamferBox, seeded } from '../pieces/geometry';

const CLOUD_RANGE = 130;

export interface Sky {
  group: Group;
  setAtmosphere(atmosphere: Atmosphere): void;
  update(dt: number, camera: Vector3): void;
}

export function createSky(): Sky {
  const horizon = new Color();
  const zenith = new Color();
  const dome = new Mesh(
    new SphereGeometry(190, 24, 12),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { horizon: { value: horizon }, zenith: { value: zenith } },
      vertexShader: `
        varying float height;
        void main() {
          height = normalize(position).y;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 horizon;
        uniform vec3 zenith;
        varying float height;
        void main() {
          float t = floor(clamp(height * 1.6, 0.0, 1.0) * 14.0) / 14.0;
          gl_FragColor = vec4(mix(horizon, zenith, t), 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );

  const random = seeded(7);
  const material = new MeshBasicMaterial({ color: '#f7fbfd', fog: false });
  const clouds = Array.from({ length: 14 }, () => {
    const puffs = Array.from({ length: 3 + Math.floor(random() * 3) }, (_, i) =>
      chamferBox(6 + random() * 8, 1.6 + random() * 1.8, 5 + random() * 5, 0.7, i * 5 - 8, 0, random() * 5),
    );
    const cloud = new Mesh(mergeGeometries(puffs), material);
    cloud.position.set(
      (random() - 0.5) * 2 * CLOUD_RANGE,
      42 + random() * 14,
      (random() - 0.5) * 2 * CLOUD_RANGE,
    );
    return cloud;
  });

  const group = new Group();
  group.add(dome, ...clouds);
  return {
    group,
    setAtmosphere(atmosphere) {
      horizon.set(atmosphere.horizon);
      zenith.set(atmosphere.zenith);
    },
    update(dt, camera) {
      dome.position.copy(camera);
      for (const cloud of clouds) {
        cloud.position.x += dt * 0.7;
        if (cloud.position.x > CLOUD_RANGE) cloud.position.x = -CLOUD_RANGE;
      }
    },
  };
}
