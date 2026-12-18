import { Color, DoubleSide, FrontSide, Matrix4, ShaderMaterial, type DataArrayTexture, type Texture, type Vector3 } from 'three';
import type { Atmosphere } from '../map/types';
import { SUN_DIRECTION } from './sun';

/** Valores de luz compartilhados por tudo que usa textura de bloco. */
export interface Lighting {
  blocks: { value: DataArrayTexture };
  sky: { value: Color };
  bounce: { value: Color };
  sun: { value: Color };
  sunDirection: { value: Vector3 };
  fogColor: { value: Color };
  fogRange: { value: [number, number] };
  shadowMap: { value: Texture | null };
  shadowMatrix: { value: Matrix4 };
}

const AMBIENT_POWER = 1.9 / Math.PI;

export function createLighting(blocks: DataArrayTexture): Lighting {
  return {
    blocks: { value: blocks },
    sky: { value: new Color() },
    bounce: { value: new Color() },
    sun: { value: new Color() },
    sunDirection: { value: SUN_DIRECTION },
    fogColor: { value: new Color() },
    fogRange: { value: [1, 2] },
    shadowMap: { value: null },
    shadowMatrix: { value: new Matrix4() },
  };
}

export function applyAtmosphere(lighting: Lighting, atmosphere: Atmosphere): void {
  lighting.sky.value.set(atmosphere.ambient).multiplyScalar(AMBIENT_POWER);
  lighting.bounce.value.set(atmosphere.bounce).multiplyScalar(AMBIENT_POWER);
  lighting.sun.value.set(atmosphere.sun).multiplyScalar(atmosphere.sunPower / Math.PI);
  lighting.fogColor.value.set(atmosphere.horizon);
}

/*
 * A luz é calculada por vértice; por pixel sobra uma leitura de textura e uma de sombra.
 * Raiz e quadrado fazem o papel da conversão de cor sRGB, que é bem mais cara.
 * light = (tom, quanto olha pra cima, quanto olha pro sol), tudo já gravado na malha.
 */
const VERTEX = `
  attribute vec3 light;
  attribute float layer;
  uniform vec3 sky;
  uniform vec3 bounce;
  uniform vec3 sun;
  varying vec2 vUv;
  flat varying float vLayer;
  varying vec3 vAmbient;
  varying vec3 vSun;
  #ifdef WORLD
    uniform vec2 fogRange;
    uniform mat4 shadowMatrix;
    varying float vFog;
    varying vec3 vShadow;
  #endif

  #ifdef BONES
    attribute float bone;
    uniform mat4 bones[BONES];
    uniform vec3 sunDirection;
  #endif

  void main() {
    #ifdef BONES
      mat4 model = modelMatrix * bones[int(bone)];
      vec3 facing = normalize(mat3(model) * normal);
      vec3 shine = vec3(light.x, facing.y * 0.5 + 0.5, max(0.0, dot(facing, sunDirection)));
    #else
      mat4 model = modelMatrix;
      vec3 shine = light;
    #endif
    vec4 world = model * vec4(position, 1.0);
    vec4 view = viewMatrix * world;
    gl_Position = projectionMatrix * view;
    vUv = uv;
    bool glows = layer >= 128.0;
    vLayer = glows ? layer - 128.0 : layer;
    vAmbient = glows ? vec3(1.0) : mix(bounce, sky, shine.y) * shine.x;
    vSun = glows ? vec3(0.0) : sun * shine.z * shine.x;
    #ifdef WORLD
      vFog = smoothstep(fogRange.x, fogRange.y, length(view.xyz));
      vShadow = (shadowMatrix * world).xyz;
    #endif
  }`;

const FRAGMENT = `
  uniform sampler2DArray blocks;
  varying vec2 vUv;
  flat varying float vLayer;
  varying vec3 vAmbient;
  varying vec3 vSun;
  #ifdef WORLD
    uniform vec3 fogColor;
    varying float vFog;
    #ifdef SHADOWS
      uniform sampler2DShadow shadowMap;
      varying vec3 vShadow;
    #endif
  #endif

  void main() {
    float layer = vLayer;
    if (layer >= 64.0) {
      vec2 cell = mod(floor(vUv), 8.0);
      layer += floor(fract(sin(cell.x * 12.99 + cell.y * 78.23) * 437.5) * 3.0) - 64.0;
    }
    vec4 texel = texture(blocks, vec3(vUv, layer));
    #ifdef CUTOUT
      if (texel.a < 0.5) discard;
    #endif
    vec3 light = vAmbient + vSun;
    #if defined(WORLD) && defined(SHADOWS)
      light = vAmbient + vSun * texture(shadowMap, vShadow);
    #endif
    vec3 color = texel.rgb * texel.rgb * light;
    #ifdef WORLD
      color = mix(color, fogColor, vFog);
    #endif
    gl_FragColor = vec4(sqrt(color), 1.0);
  }`;

export interface BlockMaterialOptions {
  cutout?: boolean;
  /** Com neblina e sombra. Os braços não usam. */
  world?: boolean;
  /** Matrizes que movem cada parte de um boneco. */
  bones?: Matrix4[];
  /** Outro conjunto de texturas no lugar dos blocos. */
  textures?: DataArrayTexture;
}

/** Neblina até a distância de visão escolhida, ou a do próprio mapa quando ela for menor. */
export function fogFor({ fog: [near, far] }: Atmosphere, viewDistance: number): [number, number] {
  return viewDistance >= far ? [near, far] : [viewDistance * 0.45, viewDistance];
}

export function createBlockMaterial(lighting: Lighting, { cutout, world, bones, textures }: BlockMaterialOptions): ShaderMaterial {
  const defines: Record<string, string> = {};
  if (cutout) defines.CUTOUT = '';
  if (world) defines.WORLD = '';
  if (bones) defines.BONES = String(bones.length);
  return new ShaderMaterial({
    uniforms: { ...lighting, ...(textures && { blocks: { value: textures } }), ...(bones && { bones: { value: bones } }) },
    defines,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    side: cutout ? DoubleSide : FrontSide,
  });
}

export function setShadowSampling(material: ShaderMaterial, on: boolean): void {
  if (on === ('SHADOWS' in material.defines)) return;
  if (on) material.defines.SHADOWS = '';
  else delete material.defines.SHADOWS;
  material.needsUpdate = true;
}
