import {
  Box3,
  DataArrayTexture,
  Mesh,
  OrthographicCamera,
  Scene,
  Vector3,
  WebGLRenderTarget,
  type Object3D,
  type WebGLRenderer,
} from 'three';
import { CHARACTERS } from '../sim/characters';
import { ON_FOOT } from '../sim/drive';
import { WEAPONS, weaponIndex } from '../sim/weapons';
import { ITEMS } from '../kart/items';
import { AvatarRig } from './avatarRig';
import { createBlockMaterial, type Lighting } from './blockMaterial';
import { characterGeometry, characterMounts } from './characterModel';
import { itemGeometry } from './itemModels';
import { weaponGeometry } from './weaponMesh';

export interface Icons {
  weapons: string[];
  characters: string[];
  /** Na ordem de ITEMS. */
  items: string[];
}

interface Shot {
  object: Object3D;
  center: Vector3;
  /** Metade da largura que a foto mostra, em metros. */
  half: number;
  /** Arruma o que é dividido entre as fotos, logo antes do clique. */
  prepare?: () => void;
}

/** Fotografa armas e personagens uma vez, ao abrir. Assim não há PNG pra manter. */
export function drawIcons(renderer: WebGLRenderer, lighting: Lighting, skins: DataArrayTexture): Icons {
  const photograph = (width: number, height: number, shots: readonly Shot[]): string[] => {
    const target = new WebGLRenderTarget(width, height, { samples: 4 });
    const pixels = new Uint8Array(width * height * 4);
    const canvas = Object.assign(document.createElement('canvas'), { width, height });
    const context = canvas.getContext('2d')!;
    const camera = new OrthographicCamera();
    const pictures = shots.map(({ object, center, half, prepare }) => {
      prepare?.();
      const scene = new Scene().add(object);
      const tall = (half * height) / width;
      Object.assign(camera, { left: -half, right: half, top: tall, bottom: -tall, near: 0, far: 10 });
      camera.position.set(center.x, center.y, 5);
      camera.updateProjectionMatrix();
      renderer.setRenderTarget(target);
      renderer.setClearColor(0, 0);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
      const image = context.createImageData(width, height);
      for (let y = 0; y < height; y++) {
        image.data.set(pixels.subarray((height - 1 - y) * width * 4, (height - y) * width * 4), y * width * 4);
      }
      context.putImageData(image, 0, 0);
      return canvas.toDataURL();
    });
    renderer.setRenderTarget(null);
    renderer.setClearColor(0, 1);
    target.dispose();
    return pictures;
  };

  const metal = createBlockMaterial(lighting, {});
  const weapons = WEAPONS.map((_, index): Shot => {
    const object = new Mesh(weaponGeometry(index), metal);
    object.rotation.y = Math.PI / 2;
    const box = new Box3().setFromObject(object);
    const size = box.getSize(new Vector3());
    // Pistola e faca aparecem maiores que o tamanho real, senão somem do lado dos fuzis.
    return { object, center: box.getCenter(new Vector3()), half: Math.max(size.x / 2, size.y * 1.25, 0.2) * 1.06 };
  });

  const rig = new AvatarRig();
  const pose = () => rig.update({ id: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, speed: 0, grounded: true, crouched: false, dead: false, sitting: -1, heading: 0, ride: ON_FOOT, seat: 0, lean: 0, drift: 0, boosting: false, starred: false, spinning: false, reloading: false, weapon: weaponIndex('peixeira') }, 0, 1);
  const cloth = createBlockMaterial(lighting, { bones: rig.matrices, textures: skins });
  const characters = CHARACTERS.map((_, index): Shot => {
    const object = new Mesh(characterGeometry(index, 'blue'), cloth);
    object.rotation.y = Math.PI - 0.45;
    object.frustumCulled = false;
    const prepare = () => {
      rig.wear(characterMounts(index));
      pose();
    };
    return { object, center: new Vector3(0, 1.45, 0), half: 0.68, prepare };
  });
  const items = ITEMS.map((_, kind): Shot => {
    const object = new Mesh(itemGeometry(kind), metal);
    object.rotation.set(0.25, Math.PI - 0.6, 0, 'XYZ');
    const box = new Box3().setFromObject(object);
    const size = box.getSize(new Vector3());
    return { object, center: box.getCenter(new Vector3()), half: Math.max(size.x, size.y) * 0.56 };
  });
  const pictures = photograph(320, 128, weapons);
  // Roupa clara estoura na luz que as armas escuras precisam.
  for (const light of [lighting.sky, lighting.bounce, lighting.sun]) light.value.multiplyScalar(0.5);
  return { weapons: pictures, items: photograph(160, 160, items), characters: photograph(192, 192, characters) };
}
