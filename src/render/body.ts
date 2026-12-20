/** Dois terços de metro por parte, num corpo de 1,8 m. */
const UNIT = 2 / 3;

/** Medidas em metros. A frente é -z e os pés ficam em y = 0. */
export const BODY = {
  hip: UNIT,
  hipWidth: 0.2 * UNIT,
  shoulder: 0.8 * UNIT,
  shoulderWidth: 0.4 * UNIT,
  neck: 0.9 * UNIT,
  arm: UNIT,
};
/** Do ombro ao cotovelo. O antebraço tem a origem no cotovelo. */
export const ELBOW = 0.33;
/** O braço é mais fino do que o modelo, senão some a cintura. */
export const ARM_WIDTH = 0.82;
