import {
  DepthTexture,
  DoubleSide,
  LessEqualCompare,
  LinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  Scene,
  UnsignedIntType,
  Vector3,
  WebGLRenderTarget,
  type BufferGeometry,
  type Object3D,
  type Texture,
  type WebGLRenderer,
} from 'three';

export const SUN_DIRECTION = new Vector3(26, 42, 18).normalize();

const BIAS = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.4992, 0, 0, 0, 1);

/** Sombra do sol, calculada uma única vez por mapa. */
export class SunShadow {
  readonly matrix = new Matrix4();
  private readonly camera = new OrthographicCamera();
  private target!: WebGLRenderTarget;
  private readonly material = new MeshBasicMaterial({
    colorWrite: false,
    side: DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 2,
    polygonOffsetUnits: 2,
  });

  constructor(size: number) {
    this.resize(size);
  }

  /** Depois de mudar o tamanho, a sombra precisa ser calculada de novo. */
  resize(size: number): void {
    this.target?.dispose();
    const depth = new DepthTexture(size, size, UnsignedIntType);
    depth.compareFunction = LessEqualCompare;
    depth.minFilter = depth.magFilter = LinearFilter;
    this.target = new WebGLRenderTarget(size, size, { depthTexture: depth });
  }

  get size(): number {
    return this.target.width;
  }

  get texture(): Texture {
    return this.target.depthTexture!;
  }

  render(renderer: WebGLRenderer, casters: Object3D, unseen: BufferGeometry, reach: number): void {
    const { camera } = this;
    Object.assign(camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 260 });
    camera.position.copy(SUN_DIRECTION).multiplyScalar(130);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    this.matrix.copy(BIAS).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);

    const scene = new Scene();
    scene.overrideMaterial = this.material;
    const extra = new Mesh(unseen);
    extra.frustumCulled = false;
    scene.add(casters, extra);
    renderer.setRenderTarget(this.target);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
  }
}
