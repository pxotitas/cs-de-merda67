import { BackSide, Color, Group, Mesh, MeshBasicMaterial, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Atmosphere } from '../map/types';
import { chamferBox, seeded } from '../pieces/geometry';
import { ORBIT } from '../sim/daylight';

const CLOUD_RANGE = 130;

/** Metade da largura da faixa do céu por onde o sol e a lua passam, em radianos, já com a folga da nuvem. */
const CLEAR_LANE = 0.62;
/** Do outro lado do céu, na mesma altura. */
const OPPOSITE = new Vector3(-1, 1, -1);

/** A lua é vazada, então nuvem atrás aparecia por dentro dela. */
function crossesOrbit(x: number, z: number): boolean {
  const away = Math.abs(Math.atan2(z, x) - Math.atan2(ORBIT.z, ORBIT.x));
  return Math.min(away, Math.PI * 2 - away) < CLEAR_LANE || Math.hypot(x, z) < CLOUD_RANGE * 0.2;
}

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
    if (crossesOrbit(cloud.position.x, cloud.position.z)) cloud.position.multiply(OPPOSITE);
    return cloud;
  });
  return new Group().add(dome, ...clouds);
}
