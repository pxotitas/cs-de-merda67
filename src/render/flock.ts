import { dye, flat, hide, horn, plate, ring, square, tuft, type Knot } from './furry';
import { arm, bandana, BODY_WOOL, ear, eye, face, fleece, HEAD_SIDE_WOOL, HEAD_WOOL, leg, limbs, purpleSheep, SIDE_WOOL, skull, wool } from './sheep';
import { both, loosen, type Prop, type Vec } from './prop';

export const sides = (make: (s: number) => Vec[]): Vec[] => [-1, 1].flatMap(make);
export const teamed = (props: readonly Prop[]): Prop[] => props.map((prop) => ({ ...prop, team: true }));

/** Tronco de pelo curto, dos bodes e cabritos. */
export const TRUNK: readonly Vec[] = [...ring(8, -0.1, 0.2, 0, 0.02), ...ring(8, 0.12, 0.27, 0, 0.02), ...ring(8, 0.42, 0.28, 0, 0.02), ...ring(8, 0.6, 0.16)];
export const tail = (): Prop => loosen('tail', [0, 0.1, 0.25], [hide('torso', 'pelo', [[-0.06, 0.12, 0.26], [0.06, 0.12, 0.26], [0, 0.02, 0.25], [-0.05, 0.3, 0.38], [0.05, 0.3, 0.38], [0, 0.26, 0.42]])])[0];

/** Topete entre os chifres. */
export const forelock = (): Prop => hide('head', 'lã', [...sides((s): Vec[] => [[s * 0.15, 0.39, 0.02], [s * 0.1, 0.49, 0.02], [s * 0.1, 0.47, -0.17], [s * 0.06, 0.33, -0.325]]), [0, 0.4, 0.13], [0, 0.27, -0.33]]);
export const beard = (length: number): Prop => loosen('dangle', [0, -0.01, -0.3], [hide('head', 'lã', [...sides((s): Vec[] => [[s * 0.07, -0.0, -0.4], [s * 0.08, -0.01, -0.22], [s * 0.04, -length * 0.6, -0.39]]), [0, -length, -0.4], [0, -length * 0.7, -0.3]])])[0];

/** Cabeça de quem não tem lã: nuca coberta, chifre, orelha e olho. */
export const bareHead = (lids?: Parameters<typeof face>[0]): Prop[] => [...face(lids), hide('head', 'pelo', [...sides((s): Vec[] => [[s * 0.15, 0.4, -0.1], [s * 0.15, 0.3, 0.12], [s * 0.1, 0.1, 0.12]]), [0, 0.42, 0.1]])];

export const horns = (path: (s: number) => Knot[]): Prop[] => both((s) => [horn('head', 'chifre', path(s))]);

/** Concha do carneiro: sai do alto da cabeça e dá uma volta em torno da orelha. */
const CURL_TURNS = 8;
export const curl = (s: number): Knot[] =>
  Array.from({ length: CURL_TURNS + 1 }, (_, i): Knot => {
    const t = i / CURL_TURNS;
    const angle = 1.9 - t * 5.4;
    const reach = 0.175 - t * 0.075;
    return [s * (0.13 + t * 0.2), 0.32 + Math.sin(angle) * reach, 0.0 - Math.cos(angle) * reach * 1.05, 0.085 * (1 - t) + 0.012];
  });

const helmet = (): Prop[] => [
  flat('head', 'verde-oliva', [...ring(8, 0.36, 0.27, 0, -0.02), ...ring(8, 0.48, 0.25, 0, -0.02), ...ring(8, 0.6, 0.15, 0, -0.01)]),
  flat('head', 'verde-oliva', [...ring(8, 0.34, 0.31, 0, -0.03), ...ring(8, 0.375, 0.29, 0, -0.03)]),
  // Fita que prende o capacete.
  ...both((s) => [flat('head', 'bronze escuro', [[s * 0.205, 0.35, -0.11], [s * 0.215, 0.35, -0.07], [s * 0.125, 0.0, -0.2], [s * 0.13, 0.0, -0.16], [s * 0.18, 0.35, -0.09], [s * 0.1, 0.0, -0.18]])]),
];

const soldier = (): Prop[] => [...fleece(), ...bandana(), ...face('bravo'), ...helmet(), ...wool('head', [HEAD_WOOL[2]], []), ...limbs()];

/** Franja que tapa um olho. */
const fringe = (): Prop[] => loosen('sway', [0, 0.46, -0.2], [
  hide('head', 'lã', [[-0.17, 0.5, -0.2], [0.2, 0.52, -0.16], [0.24, 0.3, -0.2], [0.2, 0.12, -0.35], [0.12, 0.06, -0.38], [0.03, 0.22, -0.39], [-0.06, 0.36, -0.36], [-0.17, 0.4, -0.31], [0.1, 0.4, -0.38], [0.22, 0.4, -0.02]]),
]);

const emo = (): Prop[] => dye([...fleece(), ...bandana(), ...skull(), ...both(ear), ...eye(-1), ...fringe(), ...wool('head', HEAD_WOOL, HEAD_SIDE_WOOL), ...limbs()], 'escura');

/** Da cintura pra cima, o lado direito virou máquina. */
const halfRobot = (): Prop[] => {
  const left = <T extends readonly number[]>(list: readonly T[]) => list.map(([x, ...rest]) => [-x, ...rest] as unknown as T);
  return [
    tuft('torso', 'lã de baixo', [0, 0.22, 0.03], [0.27, 0.34, 0.25], 8),
    ...wool('torso', [...left(SIDE_WOOL), ...BODY_WOOL.map(([, y, z, size]) => [-0.07, y, z, size] as (typeof BODY_WOOL)[number])], []),
    flat('torso', 'ferro', [...ring(4, 0.0, 0.24, 0.16, 0.03), ...ring(4, 0.5, 0.24, 0.16, 0.03)]),
    flat('torso', 'grafite', plate([[0.06, 0.2, -0.155], [0.24, 0.2, -0.155], [0.06, 0.36, -0.155], [0.24, 0.36, -0.155]])),
    flat('torso', 'vermelho', square(0.1, 0.28, -0.17, 0.02, 0.02)),
    flat('torso', 'amarelo', square(0.16, 0.28, -0.17, 0.02, 0.02)),
    ...bandana(),
    ...skull(),
    ...ear(-1),
    ...eye(-1),
    ...wool('head', [...left(HEAD_SIDE_WOOL), [-0.07, 0.5, -0.04, 0.14], [-0.08, 0.3, 0.14, 0.17]], []),
    // Metade de lata da cabeça, com a lâmpada no lugar do olho.
    flat('head', 'ferro', [[0.02, 0.1, -0.31], [0.02, 0.46, -0.22], [0.02, 0.52, 0.02], [0.02, 0.1, 0.18], [0.02, 0.42, 0.18], [0.2, 0.1, -0.2], [0.2, 0.42, -0.2], [0.215, 0.42, 0.06], [0.2, 0.1, 0.1], [0.15, 0.2, -0.32], [0.15, 0.36, -0.28], [0.02, 0.34, -0.325]]),
    flat('head', 'grafite', [...plate([[0.045, 0.2, -0.345], [0.18, 0.2, -0.33], [0.045, 0.34, -0.335], [0.18, 0.34, -0.315]])]),
    ...loosen('blinker', [0.11, 0.272, -0.35], [flat('head', 'vermelho', square(0.11, 0.272, -0.36, 0.034, 0.034))]),
    // A antena balança na mola, com a lâmpada na ponta.
    ...loosen('sway', [0.25, 0.4, 0.01], [
      horn('head', 'ferro', [[0.2, 0.3, 0, 0.03], [0.27, 0.42, 0.02, 0.018], [0.27, 0.66, 0.02, 0.012], [0.27, 0.67, 0.02, 0.0]], 4),
      flat('head', 'vermelho', [...ring(4, 0.63, 0.035, 0.27, 0.02), ...ring(4, 0.7, 0.035, 0.27, 0.02)]),
    ]),
    ...arm('armLeft', -1),
    ...arm('armRight', 1, 'ferro'),
    ...leg('Left', -0.03),
    ...leg('Right', 0.03, 'ferro'),
  ];
};

/** O chifre ocupa o lugar da orelha. */
const ram = (): Prop[] => [...fleece(), ...bandana(), ...skull(), ...both((s) => eye(s, 'bravo')), ...wool('head', HEAD_WOOL, []), ...horns(curl), ...limbs()];

export const goatHorns = (s: number): Knot[] => [[s * 0.08, 0.38, -0.12, 0.06], [s * 0.1, 0.55, -0.07, 0.052], [s * 0.14, 0.7, 0.02, 0.04], [s * 0.18, 0.8, 0.15, 0.024], [s * 0.2, 0.84, 0.25, 0]];
const goat = (): Prop[] => dye([hide('torso', 'lã', TRUNK), tail(), ...bandana(), ...bareHead(), forelock(), beard(0.28), ...horns(goatHorns), ...limbs()], 'grisalha');

export const kidHorns = (s: number): Knot[] => [[s * 0.07, 0.4, -0.1, 0.045], [s * 0.085, 0.5, -0.08, 0.032], [s * 0.095, 0.57, -0.05, 0]];
const kid = (): Prop[] => dye([hide('torso', 'lã', TRUNK), tail(), ...bandana(), ...bareHead('nenhuma'), forelock(), ...horns(kidHorns), ...limbs()], 'clara');

/** Paletó, camisa e a gravata na cor do time. */
const suit = (): Prop[] => [
  flat('torso', 'grafite', TRUNK),
  flat('torso', 'branco', plate([[-0.1, 0.5, -0.26], [0.1, 0.5, -0.26], [0, 0.14, -0.28], [-0.07, 0.36, -0.275], [0.07, 0.36, -0.275]])),
  ...teamed([
    flat('torso', 'branco', [[-0.035, 0.52, -0.25], [0.035, 0.52, -0.25], [-0.055, 0.22, -0.3], [0.055, 0.22, -0.3], [0, 0.14, -0.3], [0, 0.3, -0.31], [0, 0.52, -0.22]]),
    flat('torso', 'branco', [...ring(8, 0.47, 0.285, 0, 0.02), ...ring(8, 0.62, 0.19)]),
  ]),
];
const executive = (): Prop[] => dye([...suit(), ...bareHead(), forelock(), beard(0.14), ...horns((s) => goatHorns(s).map(([x, y, z, r]): Knot => [x, 0.38 + (y - 0.38) * 0.7, z * 0.8, r])), ...limbs('grafite')], 'roxa');

const ibexHorns = (s: number): Knot[] => [[s * 0.07, 0.38, -0.14, 0.058], [s * 0.09, 0.58, -0.16, 0.054], [s * 0.12, 0.76, -0.08, 0.05], [s * 0.15, 0.86, 0.08, 0.042], [s * 0.18, 0.86, 0.26, 0.032], [s * 0.2, 0.76, 0.4, 0.018], [s * 0.21, 0.66, 0.47, 0]];
/** Pano preto da boca pra baixo, e a faixa do time com duas pontas voando atrás. */
const mask = (): Prop[] => [
  flat('head', 'preto', [...sides((s): Vec[] => [[s * 0.115, 0.19, -0.27], [s * 0.112, -0.0, -0.24], [s * 0.08, 0.17, -0.475], [s * 0.1, 0.05, -0.49], [s * 0.075, -0.05, -0.45], [s * 0.17, 0.2, -0.02], [s * 0.15, -0.04, -0.02]])]),
  ...teamed([
    flat('head', 'branco', [...sides((s): Vec[] => [[s * 0.17, 0.4, -0.1], [s * 0.13, 0.4, -0.3], [s * 0.19, 0.33, -0.1], [s * 0.15, 0.335, -0.32], [s * 0.16, 0.4, 0.13], [s * 0.16, 0.32, 0.13]])]),
    ...loosen('sway', [0, 0.35, 0.12], both((s) => [flat('head', 'branco', plate([[s * 0.01, 0.37, 0.12], [s * 0.01, 0.32, 0.12], [s * 0.13, 0.14, 0.36], [s * 0.05, 0.06, 0.4]], 0.02))])),
  ]),
];
const ninja = (): Prop[] => dye([
  flat('torso', 'preto', TRUNK),
  ...teamed([flat('torso', 'branco', [...ring(8, 0.06, 0.275, 0, 0.02), ...ring(8, 0.14, 0.285, 0, 0.02)])]),
  ...bareHead('bravo'),
  ...mask(),
  ...horns(ibexHorns),
  ...limbs('preto'),
], 'escura');

/** Os primeiros da lista. A segunda leva está em costumes.ts, e characterLooks.ts junta tudo. */
export const FIRST_FLOCK = {
  'ovelha roxa': purpleSheep,
  'ovelha soldado': soldier,
  'ovelha emo': emo,
  'meio ovelha, meio robô': halfRobot,
  'carneiro brabo': ram,
  'bode velho': goat,
  cabrito: kid,
  'bode executivo': executive,
  'íbex ninja': ninja,
} satisfies Record<string, () => Prop[]>;
