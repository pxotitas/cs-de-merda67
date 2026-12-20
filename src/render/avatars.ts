import { CircleGeometry, Group, Mesh, MeshBasicMaterial, Vector3, type DataArrayTexture, type ShaderMaterial, type Sprite } from 'three';
import type { Team } from '../map/types';
import type { RemoteView } from '../net/interpolation';
import type { Member } from '../net/protocol';
import { PLAYER } from '../sim/config';
import { DRIVER_SEAT } from '../sim/cabin';
import { inCar, inKart } from '../sim/drive';
import type { SitSpot } from '../sim/types';
import { AvatarRig } from './avatarRig';
import { characterGeometry, characterMounts } from './characterModel';
import { createBlockMaterial, applyLook, type Lighting, type Look } from './blockMaterial';
import type { RideMeshes } from './rideMeshes';
import type { Death } from './deathPose';
import { modelOf, pairOffset, weaponGeometry } from './weaponMesh';
import { createNameTag, disposeNameTag } from './nameTag';

/** Nome de inimigo só aparece com a mira quase em cima dele. */
const AIM_COSINE = Math.cos(0.05);

interface Avatar {
  root: Group;
  body: Mesh;
  material: ShaderMaterial;
  gun: Mesh;
  offGun: Mesh;
  shadow: Mesh;
  rig: AvatarRig;
  tag: Sprite;
  /** Muda quando o nome, o time ou o personagem mudam. */
  look: string;
  team: Team;
  weapon: number;
  x: number;
  z: number;
  hidden: boolean;
}

/** Os outros jogadores. Cada um custa um desenho, mais a sombra no chão e o nome. */
export class Avatars {
  readonly group = new Group();
  private readonly avatars = new Map<number, Avatar>();
  private readonly blob = new CircleGeometry(0.36, 10).rotateX(-Math.PI / 2);
  private readonly blobMaterial = new MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.3, depthWrite: false });
  private readonly gunMaterial: ShaderMaterial;
  private readonly deaths = new Map<number, Death>();
  private look: Look = { shadows: true, shadowTaps: 1, wind: false, fried: false };

  constructor(private readonly lighting: Lighting, private readonly skins: DataArrayTexture) {
    this.gunMaterial = createBlockMaterial(lighting, { world: true });
  }

  setLook(look: Look): void {
    this.look = look;
    applyLook(this.gunMaterial, look);
    for (const { material } of this.avatars.values()) applyLook(material, look);
  }

  /** Ponta do cano de alguém, pra sair dali o clarão e o rastro. */
  fire(id: number): Vector3 | null {
    const avatar = this.avatars.get(id);
    if (!avatar) return null;
    const hand = avatar.rig.fire() ? avatar.offGun : avatar.gun;
    const [y, z] = modelOf(avatar.weapon).muzzle;
    return new Vector3(0, y, z).applyMatrix4(hand.matrixWorld);
  }

  /** Conta pro boneco como ele morreu. Vale também pra quem ainda não foi desenhado. */
  die(id: number, death: Death): void {
    const avatar = this.avatars.get(id);
    if (avatar) avatar.rig.die(death);
    else this.deaths.set(id, death);
  }

  private create(look: string, { name, team, character }: Member): Avatar {
    const rig = new AvatarRig(characterMounts(character));
    const material = createBlockMaterial(this.lighting, { world: true, bones: rig.matrices, textures: this.skins });
    applyLook(material, this.look);
    const body = new Mesh(characterGeometry(character, team), material);
    const gun = new Mesh(undefined, this.gunMaterial);
    const offGun = new Mesh(undefined, this.gunMaterial);
    gun.matrixAutoUpdate = offGun.matrixAutoUpdate = false;
    body.add(gun, offGun);
    const shadow = new Mesh(this.blob, this.blobMaterial);
    shadow.position.y = 0.02;
    const tag = createNameTag(name, team);
    const root = new Group();
    root.add(body, shadow, tag);
    this.group.add(root);
    return { root, body, material, gun, offGun, shadow, rig, tag, look, team, weapon: -1, x: 0, z: 0, hidden: false };
  }

  private remove(id: number): void {
    const avatar = this.avatars.get(id);
    if (!avatar) return;
    this.group.remove(avatar.root);
    avatar.material.dispose();
    disposeNameTag(avatar.tag);
    this.avatars.delete(id);
  }

  clear(): void {
    for (const id of [...this.avatars.keys()]) this.remove(id);
  }

  update(views: readonly RemoteView[], members: readonly Member[], own: { id: number; team: Team }, eye: Vector3, forward: Vector3, dt: number, spots: readonly SitSpot[] = [], hidden: ReadonlySet<number> = new Set(), rides: Pick<RideMeshes, 'leanOf' | 'riderOf'> | null = null): void {
    const present = new Set(views.map((view) => view.id));
    for (const id of [...this.avatars.keys()]) if (!present.has(id)) this.remove(id);

    for (const view of views) {
      const member = members.find((m) => m.id === view.id);
      if (!member) continue;
      const look = `${member.team}:${member.character}:${member.name}`;
      let avatar = this.avatars.get(view.id);
      if (avatar?.look !== look) {
        this.remove(view.id);
        avatar = this.create(look, member);
        this.avatars.set(view.id, avatar);
        const death = this.deaths.get(view.id);
        if (death && view.dead) avatar.rig.die(death);
        this.deaths.delete(view.id);
      }
      avatar.hidden = hidden.has(view.id);
      const { root, body, rig, tag, shadow, gun, offGun } = avatar;
      if (avatar.weapon !== view.weapon) {
        avatar.weapon = view.weapon;
        gun.geometry = weaponGeometry(view.weapon, 'right');
        if (pairOffset(view.weapon) !== null) offGun.geometry = weaponGeometry(view.weapon, 'left');
      }
      const ahead = (avatar.x - view.x) * Math.sin(view.yaw) + (avatar.z - view.z) * Math.cos(view.yaw);
      const aside = (view.x - avatar.x) * Math.cos(view.yaw) - (view.z - avatar.z) * Math.sin(view.yaw);
      const moved = Math.hypot(avatar.x - view.x, avatar.z - view.z);
      [avatar.x, avatar.z] = [view.x, view.z];
      const lean = inKart(view) ? (rides?.leanOf(view.id) ?? null) : null;
      const rider = inCar(view) && !view.dead ? (rides?.riderOf(view) ?? null) : null;
      const armed = !lean && (!rider || view.lean > 0.5);
      const still = { ...view, speed: 0, grounded: true };
      if (lean) rig.update({ ...still, yaw: lean.yaw, pitch: 0 }, 0, dt, lean.yaw, 'wheel');
      else if (rider && armed) rig.update(still, 0, dt, rider.legs, 'window');
      else if (rider) rig.update({ ...still, yaw: rider.legs, pitch: 0 }, 0, dt, rider.legs, view.seat === DRIVER_SEAT ? 'wheel' : 'lap');
      else rig.update(view, moved > 1e-4 ? ahead / moved : 0, dt, spots[view.sitting]?.yaw, 'gun', moved > 1e-4 ? aside / moved : 0);

      gun.matrix.copy(rig.weapon.matrixWorld);
      gun.visible = !view.dead && armed;
      offGun.matrix.copy(rig.offWeapon.matrixWorld);
      offGun.visible = gun.visible && pairOffset(view.weapon) !== null;
      if (rider) root.position.copy(rider.at);
      else root.position.set(view.x, view.y, view.z);
      body.rotation.set(lean?.pitch ?? 0, lean?.yaw ?? (rider && !armed ? rider.legs : view.yaw), 0, 'YXZ');
      shadow.visible = view.grounded && !view.dead && view.sitting < 0 && !lean && !rider;
      tag.position.y = (view.crouched ? PLAYER.crouchHeight : PLAYER.height) + 0.16;
      const to = new Vector3(view.x, view.y + 1, view.z).sub(eye);
      tag.visible = !view.dead && view.id !== own.id && (member.team === own.team || inKart(view) || to.normalize().dot(forward) > AIM_COSINE);
    }
  }

  /** A neblina já cobriu quem está mais longe que isto. */
  hideBeyond(eye: Vector3, distance: number): void {
    for (const { root, hidden } of this.avatars.values()) root.visible = !hidden && root.position.distanceTo(eye) < distance;
  }
}
