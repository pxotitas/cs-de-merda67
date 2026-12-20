/** O corpo, igual em todo bicho. */
export const BODY_BONES = ['torso', 'head', 'armLeft', 'armRight', 'foreLeft', 'foreRight', 'legLeft', 'legRight', 'shinLeft', 'shinRight'] as const;
/** Enfeite que mexe sozinho. Cada bicho usa os que quiser, e flair.ts diz como cada um se comporta. */
export const FLAIR_BONES = ['lids', 'earLeft', 'earRight', 'tail', 'spin', 'sway', 'dangle', 'flame', 'ember', 'blinker', 'wingLeft', 'wingRight'] as const;
/** A posição na lista é o número gravado em cada vértice. */
export const BONES = [...BODY_BONES, ...FLAIR_BONES] as const;
export type BodyBone = (typeof BODY_BONES)[number];
export type FlairBone = (typeof FLAIR_BONES)[number];
export type Bone = (typeof BONES)[number];

/** Onde um enfeite encaixa. */
export interface Mount {
  parent: 'torso' | 'head';
  at: readonly [x: number, y: number, z: number];
}
export type Mounts = Partial<Record<FlairBone, Mount>>;
