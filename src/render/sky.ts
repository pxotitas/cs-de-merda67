import { BackSide, Color, Group, Mesh, MeshBasicMaterial, ShaderMaterial, SphereGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Atmosphere } from '../map/types';
import { chamferBox, seeded } from '../pieces/geometry';

const CLOUD_RANGE = 130;

/** Céu em faixas e nuvens quadradas. Só é desenhado pra dentro do fundo. */
export function createSky({ horizon, zenith }: Atmosphere): Group {
  const dome = new Mesh(
    new SphereGeometry(230, 32, 16),
    new ShaderMaterial({
      side: BackSide,
      uniforms: { horizon: { value: new Color(horizon) }, zenith: { value: new Color(zenith) } },
      vertexShader: `
        varying vec3 direction;
        void main() {
          direction = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 horizon;
        uniform vec3 zenith;
        varying vec3 direction;
        void main() {
          float height = normalize(direction).y;
          float t = floor(clamp(height * 1.6, 0.0, 1.0) * 14.0) / 14.0;
          gl_FragColor = vec4(sqrt(mix(horizon, zenith, t)), 1.0);
        }`,
    }),
  );
  const random = seeded(7);
  const clouds = Array.from({ length: 14 }, () => {
    const puffs = Array.from({ length: 3 + Math.floor(random() * 3) }, (_, i) =>
      chamferBox(6 + random() * 8, 1.6 + random() * 1.8, 5 + random() * 5, 0.7, i * 5 - 8, 0, random() * 5),
    );
    const cloud = new Mesh(mergeGeometries(puffs), new MeshBasicMaterial({ color: '#f7fbfd' }));
    cloud.position.set((random() - 0.5) * 2 * CLOUD_RANGE, 42 + random() * 14, (random() - 0.5) * 2 * CLOUD_RANGE);
    return cloud;
  });
  return new Group().add(dome, ...clouds);
}
