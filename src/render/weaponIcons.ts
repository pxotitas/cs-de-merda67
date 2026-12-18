import { Box3, Mesh, OrthographicCamera, Scene, Vector3, WebGLRenderTarget, type ShaderMaterial, type WebGLRenderer } from 'three';
import { WEAPONS } from '../sim/weapons';
import { weaponGeometry } from './weaponMesh';

const WIDTH = 320;
const HEIGHT = 128;

/** Fotografa cada arma de lado, pro arsenal e pro aviso de mortes. Assim não há PNG pra manter. */
export function drawWeaponIcons(renderer: WebGLRenderer, material: ShaderMaterial): string[] {
  const target = new WebGLRenderTarget(WIDTH, HEIGHT, { samples: 4 });
  const pixels = new Uint8Array(WIDTH * HEIGHT * 4);
  const canvas = Object.assign(document.createElement('canvas'), { width: WIDTH, height: HEIGHT });
  const context = canvas.getContext('2d')!;
  const camera = new OrthographicCamera();

  const icons = WEAPONS.map((_, index) => {
    const mesh = new Mesh(weaponGeometry(index), material);
    mesh.rotation.y = Math.PI / 2;
    const scene = new Scene();
    scene.add(mesh);
    const box = new Box3().setFromObject(mesh);
    const size = box.getSize(new Vector3());
    const center = box.getCenter(new Vector3());
    // Pistola e faca aparecem maiores que o tamanho real, senão somem do lado dos fuzis.
    const half = Math.max(size.x / 2, (size.y / 2) * (WIDTH / HEIGHT), 0.2) * 1.06;
    Object.assign(camera, { left: -half, right: half, top: (half * HEIGHT) / WIDTH, bottom: (-half * HEIGHT) / WIDTH, near: 0, far: 10 });
    camera.position.set(center.x, center.y, 5);
    camera.updateProjectionMatrix();

    renderer.setRenderTarget(target);
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(target, 0, 0, WIDTH, HEIGHT, pixels);
    const image = context.createImageData(WIDTH, HEIGHT);
    for (let y = 0; y < HEIGHT; y++) {
      image.data.set(pixels.subarray((HEIGHT - 1 - y) * WIDTH * 4, (HEIGHT - y) * WIDTH * 4), y * WIDTH * 4);
    }
    context.putImageData(image, 0, 0);
    return canvas.toDataURL();
  });
  renderer.setRenderTarget(null);
  renderer.setClearColor(0, 1);
  target.dispose();
  return icons;
}
