import { Color, DoubleSide, FrontSide, Matrix4, ShaderMaterial, type DataArrayTexture, type Texture, type Vector3 } from 'three';
import type { Atmosphere } from '../map/types';
import { GLOW, VARIED } from './mesher';
import { rainbowAt } from './rainbow';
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
  time: { value: number };
  /** Cor do momento da lã que muda sozinha. */
  rainbow: { value: Color };
}

/** Somado à camada, nas texturas de boneco: o pedaço é tingido pela cor do momento. */
export const DYED = 128;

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
    time: { value: 0 },
    rainbow: { value: rainbowAt(0) },
  };
}

/** Cores da noite: luar azulado, escuro mas ainda dá pra ver quem vem. */
const NIGHT = {
  ambient: new Color('#7f95d8').multiplyScalar(0.68 * AMBIENT_POWER),
  bounce: new Color('#3d4470').multiplyScalar(0.68 * AMBIENT_POWER),
  moon: new Color('#a9c0ff').multiplyScalar(1 / Math.PI),
  fog: new Color('#17234a'),
};

/** night: 0 é dia, 1 é noite. */
export function applyAtmosphere(lighting: Lighting, atmosphere: Atmosphere, night = 0): void {
  const { boost = 1 } = atmosphere;
  lighting.sky.value.set(atmosphere.ambient).multiplyScalar(AMBIENT_POWER * boost);
  lighting.bounce.value.set(atmosphere.bounce).multiplyScalar(AMBIENT_POWER * boost);
  lighting.sun.value.set(atmosphere.sun).multiplyScalar(atmosphere.sunPower / Math.PI);
  lighting.fogColor.value.set(atmosphere.horizon).lerp(NIGHT.fog, night);
  lighting.sky.value.lerp(NIGHT.ambient, night);
  lighting.bounce.value.lerp(NIGHT.bounce, night);
  lighting.sun.value.lerp(NIGHT.moon, night);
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
    uniform mat4 shadowMatrix;
    varying vec3 vView;
    varying vec3 vShadow;
  #endif

  #ifdef WIND
    uniform float time;
  #endif
  #ifdef DYES
    uniform vec3 rainbow;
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
    #ifdef WIND
      world.xz += vec2(sin(time * 1.9 + world.x * 0.7 + world.z), cos(time * 1.4 + world.z * 0.8)) * uv.y * 0.07;
    #endif
    vec4 view = viewMatrix * world;
    gl_Position = projectionMatrix * view;
    vUv = uv;
    bool glows = layer >= ${GLOW}.0;
    vLayer = glows ? layer - ${GLOW}.0 : layer;
    vAmbient = glows ? vec3(1.0) : mix(bounce, sky, shine.y) * shine.x;
    vSun = glows ? vec3(0.0) : sun * shine.z * shine.x;
    #ifdef DYES
      if (layer >= ${DYED}.0) {
        vLayer = layer - ${DYED}.0;
        vAmbient *= rainbow;
        vSun *= rainbow;
      }
    #endif
    #ifdef WORLD
      vView = view.xyz;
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
    uniform vec2 fogRange;
    varying vec3 vView;
    #ifdef SHADOWS
      uniform sampler2DShadow shadowMap;
      varying vec3 vShadow;
    #endif
  #endif

  #ifdef FRIED
    /** Imagem de CD pirata: cor estourada, poucos tons e granulado em grade. */
    vec3 fry(vec3 color) {
      float gray = dot(color, vec3(0.3, 0.59, 0.11));
      color = mix(vec3(gray), color, 1.32);
      color = (color - 0.5) * 1.14 + 0.5;
      ivec2 cell = ivec2(gl_FragCoord.xy) & 3;
      int order = ((cell.x ^ cell.y) << 1 | (cell.y & 1)) & 3;
      float grain = (float(order * 4 + (((cell.x ^ cell.y) >> 1) << 1 | (cell.y >> 1))) + 0.5) / 16.0 - 0.5;
      return floor(clamp(color, 0.0, 1.0) * 17.0 + grain + 0.5) / 17.0;
    }
  #endif

  #if defined(WORLD) && defined(SHADOWS)
    float sunlight() {
      #if SOFT > 1
        float texel = 1.1 / float(textureSize(shadowMap, 0).x);
        float total = 0.0;
        #if SOFT > 4
          for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) total += texture(shadowMap, vShadow + vec3(x, y, 0) * vec3(texel, texel, 0.0));
          return total / 9.0;
        #else
          for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) total += texture(shadowMap, vShadow + vec3(float(x) - 0.5, float(y) - 0.5, 0.0) * vec3(texel * 1.3, texel * 1.3, 0.0));
          return total / 4.0;
        #endif
      #else
        return texture(shadowMap, vShadow);
      #endif
    }
  #endif

  void main() {
    float layer = vLayer;
    if (layer >= ${VARIED}.0) {
      vec2 cell = mod(floor(vUv), 8.0);
      layer += floor(fract(sin(cell.x * 12.99 + cell.y * 78.23) * 437.5) * 3.0) - ${VARIED}.0;
    }
    vec4 texel = texture(blocks, vec3(vUv, layer));
    #ifdef CUTOUT
      if (texel.a < 0.5) discard;
    #endif
    vec3 light = vAmbient + vSun;
    #if defined(WORLD) && defined(SHADOWS)
      light = vAmbient + vSun * sunlight();
    #endif
    vec3 color = texel.rgb * texel.rgb * light;
    #ifdef WORLD
      // Por pixel: num muro comprido as pontas ficam longe, e o meio some junto com elas.
      color = mix(color, fogColor, smoothstep(fogRange.x, fogRange.y, length(vView)));
    #endif
    color = sqrt(color);
    #ifdef FRIED
      color = fry(color);
    #endif
    gl_FragColor = vec4(color, 1.0);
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
  defines.SOFT = '1';
  if (world) defines.WORLD = '';
  if (textures) defines.DYES = '';
  if (bones) defines.BONES = String(bones.length);
  return new ShaderMaterial({
    uniforms: { ...lighting, ...(textures && { blocks: { value: textures } }), ...(bones && { bones: { value: bones } }) },
    defines,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    side: cutout ? DoubleSide : FrontSide,
  });
}

export interface Look {
  shadows: boolean;
  shadowTaps: number;
  wind: boolean;
  /** Filtro de cor estourada. */
  fried: boolean;
}

/** Liga e desliga partes do shader. Trocar recompila, então só mexe no que mudou. */
export function applyLook(material: ShaderMaterial, look: Look): void {
  const wanted: Record<string, string | null> = {
    SHADOWS: look.shadows ? '' : null,
    SOFT: String(look.shadowTaps),
    WIND: look.wind && 'CUTOUT' in material.defines ? '' : null,
    FRIED: look.fried ? '' : null,
  };
  for (const [name, value] of Object.entries(wanted)) {
    if ((material.defines[name] ?? null) === value) continue;
    if (value === null) delete material.defines[name];
    else material.defines[name] = value;
    material.needsUpdate = true;
  }
}
