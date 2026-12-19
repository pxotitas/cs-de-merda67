/** Números dos bots. Distâncias em metros, tempos em segundos, ângulos em radianos. */
export const BOTS = {
  /** Chance de a ronda ir conferir um canto de renascer. */
  checksCorner: 0.7,
  count: 4,
  /** Meia abertura da visão. */
  fov: 1.05,
  /** Colado, dá pra sentir a pessoa até de costas. */
  feel: 2,
  /** Passo correndo e tiro, ouvidos através da parede. */
  stepHearing: 8,
  shotHearing: 45,
  quietHearing: 9,
  /** Erro no palpite de onde veio um barulho, por metro de distância. */
  earError: 0.12,
  /** Quanto tempo ele lembra de quem sumiu. */
  memory: 9,
  /** De quanto em quanto tempo olha em volta e repensa. */
  lookEvery: 0.1,
  thinkEvery: 0.25,
  /** Até onde procura um lugar pra se esconder, e quantos testa por vez. */
  coverReach: 18,
  coverTries: 16,
  hideTime: 7,
  /** Distância da granada. Perto demais ela volta em quem jogou. */
  grenadeReach: [7, 17] as const,
  blindTime: 2.4,
  smokeRadius: 2.4,
};

/** Como a malha de navegação é cortada. O raio tem folga pra ninguém andar raspando na beirada. */
export const NAVMESH = { cell: 0.2, cellHeight: 0.1, radius: 0.4, climb: 0.5, slope: 46, spots: 260 };
