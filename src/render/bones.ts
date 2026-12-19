/** Partes do boneco. A posição na lista é o número gravado em cada vértice. */
export const BONES = ['torso', 'head', 'armLeft', 'armRight', 'legLeft', 'legRight', 'shinLeft', 'shinRight'] as const;
export type Bone = (typeof BONES)[number];
