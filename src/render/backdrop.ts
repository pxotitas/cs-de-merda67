import {
  BackSide,
  BoxGeometry,
  Color,
  CubeCamera,
  LessEqualDepth,
  LinearFilter,
  Mesh,
  Scene,
  ShaderMaterial,
  WebGLCubeRenderTarget,
  type Object3D,
  type WebGLRenderer,
} from 'three';

const SIZE = 1024;

/**
 * Fundo do mapa. Céu, nuvens e morros viram seis imagens uma única vez;
 * durante o jogo sobra um cubo com elas, pintado só onde nada mais cobriu.
 */
export class Backdrop {
  readonly mesh: Mesh<BoxGeometry, ShaderMaterial>;
  private readonly target = new WebGLCubeRenderTarget(SIZE, { minFilter: LinearFilter });

  constructor() {
    const material = new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      depthFunc: LessEqualDepth,
      uniforms: { view: { value: this.target.texture }, fogColor: { value: new Color() }, haze: { value: 0 } },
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
        varying vec3 direction;
        void main() {
          float low = 1.0 - smoothstep(0.1, 0.7, normalize(direction).y);
          gl_FragColor = vec4(mix(textureCube(view, direction).rgb, sqrt(fogColor), haze * low), 1.0);
        }`,
    });
    this.mesh = new Mesh(new BoxGeometry(2, 2, 2), material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 10;
  }

  /** amount 0 a 1: quanto a neblina cobre os morros e o horizonte. */
  setHaze(color: Color, amount: number): void {
    this.mesh.material.uniforms.fogColor.value.copy(color);
    this.mesh.material.uniforms.haze.value = amount;
  }

  capture(renderer: WebGLRenderer, objects: Object3D[], height: number): void {
    const scene = new Scene();
    scene.add(...objects);
    const camera = new CubeCamera(1, 400, this.target);
    camera.position.y = height;
    renderer.autoClear = true;
    camera.update(renderer, scene);
    renderer.autoClear = false;
  }
}
