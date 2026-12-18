/** Celular e tablet: o ponteiro principal é o dedo. Notebook com tela de toque continua no mouse. */
export const isTouch = matchMedia('(hover: none) and (pointer: coarse)').matches;
