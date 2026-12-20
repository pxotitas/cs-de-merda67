import { POSTERS, ROAMER_PICTURES } from './materials';

export const PICTURES = [...POSTERS, ...ROAMER_PICTURES];
export type PictureName = (typeof PICTURES)[number];

/** Como cada imagem se apresenta quando pega alguém. */
export const PICTURE_TITLES: Readonly<Record<PictureName, string>> = {
  gato_sol: 'Gato Solar',
  cachorro_maca: 'Salsicha da Maçã',
  corinthians: 'Corinthians',
  snoopy: 'Snoopy',
  sorriso_ronaldo: 'Sorriso Ronaldo',
  bandeira_trans: 'Bandeira Trans',
  cachorro_chapeu: 'Cãoboy',
  loopcinema: 'loopcinema',
  ovelha: 'Ovelha Emo',
  dariacore: 'Dariacore',
  salsicha_capa: 'Salsicha de Capa',
  jolyne: 'Jolyne',
  gato_olhudo: 'Gato Olhudo',
  cachorro_dino: 'Cachorrossauro',
  boa_noite: 'Pezinhos da Boa Noite',
};
