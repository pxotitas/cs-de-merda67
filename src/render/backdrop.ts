import {
  BackSide,
  BoxGeometry,
  Color,
  CubeCamera,
  LessEqualDepth,
  LinearFilter,
  Mesh,
  Scene,
  Vector3,
  ShaderMaterial,
  type Texture,
  WebGLCubeRenderTarget,
  type Object3D,
  type WebGLRenderer,
} from 'three';
import { SKY_BODIES, skyBodyAt } from '../sim/daylight';

const SIZE = 1024;
const [SUN, MOON] = SKY_BODIES;

/**
 * Fundo do mapa. Céu e nuvens viram seis imagens uma única vez;
 * durante o jogo sobra um cubo com elas, pintado só onde nada mais cobriu.
 */
export class Backdrop {
  readonly mesh: Mesh<BoxGeometry, ShaderMaterial>;
  private readonly target = new WebGLCubeRenderTarget(SIZE, { minFilter: LinearFilter });

  constructor() {
    const material = new ShaderMaterial({
      defines: { SUN_SIZE: SUN.size, MOON_SIZE: MOON.size, MOON_EDGE: Math.cos(MOON.size) },
      side: BackSide,
      depthWrite: false,
      depthFunc: LessEqualDepth,
      uniforms: { view: { value: this.target.texture }, fogColor: { value: new Color() }, haze: { value: 0 }, night: { value: 0 }, sunMap: { value: null }, moonMap: { value: null }, sunAt: { value: new Vector3() }, moonAt: { value: new Vector3() }, sunRage: { value: 0 }, moonRage: { value: 0 } },
      vertexShader: `
        varying vec3 direction;
        void main() {
          direction = position;
          vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
          gl_Position = clip.xyww;
        }`,
      fragmentShader: `
        uniform samplerCube view;
        uniform vec3 fogColor;
        uniform float haze;
        uniform float night;
        uniform sampler2D sunMap;
        uniform sampler2D moonMap;
        uniform vec3 sunAt;
        uniform vec3 moonAt;
        uniform float sunRage;
        uniform float moonRage;
        varying vec3 direction;
        #ifdef FRIED
          /** Faixas de cor no céu, como GIF de 256 cores. */
          vec3 fry(vec3 color) {
            float gray = dot(color, vec3(0.3, 0.59, 0.11));
            color = (mix(vec3(gray), color, 1.35) - 0.5) * 1.14 + 0.5;
            float grain = fract(dot(floor(gl_FragCoord.xy), vec2(0.5, 0.25))) - 0.375;
            return floor(clamp(color, 0.0, 1.0) * 17.0 + grain + 0.5) / 17.0;
          }
        #endif
        /** Figura colada no céu, virada pra quem olha. */
        vec4 sticker(sampler2D image, vec3 way, vec3 at, float size) {
          vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), at));
          vec2 uv = vec2(-dot(way, right), dot(way, cross(at, right))) / size * 0.5 + 0.5;
          vec4 color = texture2D(image, clamp(uv, 0.0, 1.0));
          bool inside = dot(way, at) > 0.0 && uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0;
          return inside ? color : vec4(0.0);
        }
        vec4 furious(vec4 body, float rage) {
          float bright = dot(body.rgb, vec3(0.4, 0.45, 0.15));
          return vec4(mix(body.rgb, vec3(1.0, 0.16, 0.08) * (bright * 1.3 + 0.15), rage), body.a);
        }
        float stars(vec3 way) {
          vec3 cell = floor(way * 60.0);
          float chance = fract(sin(dot(cell, vec3(12.99, 78.23, 37.71))) * 43758.5);
          vec3 spot = abs(fract(way * 60.0) - 0.5);
          return step(0.985, chance) * step(max(spot.x, max(spot.y, spot.z)), 0.24) * smoothstep(0.0, 0.25, way.y);
        }
        void main() {
          vec3 way = normalize(direction);
          float low = 1.0 - smoothstep(0.1, 0.7, normalize(direction).y);
          vec3 color = mix(textureCube(view, direction).rgb, sqrt(fogColor), haze * low);
          color = mix(color, color * color * vec3(0.16, 0.22, 0.48) + vec3(0.015, 0.025, 0.085), night);
          // A lua é um arco: sem isso apareceria estrela dentro dela.
          color += stars(way) * night * step(dot(way, moonAt), MOON_EDGE);
          vec4 sun = furious(sticker(sunMap, way, sunAt, SUN_SIZE * (1.0 + sunRage * 0.5)), sunRage);
          vec4 moon = furious(sticker(moonMap, way, moonAt, MOON_SIZE * (1.0 + moonRage * 0.7)), moonRage);
          color = mix(color, sun.rgb, sun.a);
          color = mix(color, moon.rgb, moon.a);
          #ifdef FRIED
            color = fry(color);
          #endif
          gl_FragColor = vec4(color, 1.0);
        }`,
    });
    this.mesh = new Mesh(new BoxGeometry(2, 2, 2), material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 10;
  }

  setStickers(sun: Texture, moon: Texture): void {
    Object.assign(this.mesh.material.uniforms.sunMap, { value: sun });
    Object.assign(this.mesh.material.uniforms.moonMap, { value: moon });
  }

  /** 0 é dia, 1 é noite. Um afunda enquanto o outro sobe. */
  setNight(night: number): void {
    const { uniforms } = this.mesh.material;
    uniforms.night.value = night;
    uniforms.sunAt.value.copy(skyBodyAt(0, night));
    uniforms.moonAt.value.copy(skyBodyAt(1, night));
  }

  /** rage de 0 a 1: a figura incha e fica vermelha. */
  setRage(body: number, rage: number): void {
    const { sunRage, moonRage } = this.mesh.material.uniforms;
    sunRage.value = body === 0 ? rage : 0;
    moonRage.value = body === 1 ? rage : 0;
  }

  setFried(on: boolean): void {
    const { material } = this.mesh;
    if (on === 'FRIED' in material.defines) return;
    if (on) material.defines.FRIED = '';
    else delete material.defines.FRIED;
    material.needsUpdate = true;
  }

  /** amount 0 a 1: quanto a neblina cobre o horizonte. */
  setHaze(color: Color, amount: number): void {
    this.mesh.material.uniforms.fogColor.value.copy(color);
    this.mesh.material.uniforms.haze.value = amount;
  }

  capture(renderer: WebGLRenderer, objects: Object3D[]): void {
    const scene = new Scene();
    scene.add(...objects);
    const camera = new CubeCamera(1, 400, this.target);
    renderer.autoClear = true;
    camera.update(renderer, scene);
    renderer.autoClear = false;
  }
}
