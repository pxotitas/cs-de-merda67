import { weaponIndex, WEAPONS, type WeaponKind } from './weapons';

/** Quanto custa cada arma na loja do casual. Corpo a corpo é de graça: todo mundo começa com a sua. */
const COST: Record<string, number> = {
  cuspideira: 200, fofoqueira: 300, faisca: 400, matraquinha: 500, garrucha: 500, 'duas-caras': 500, grampeador: 500, 'trinca-ferro': 600, marretinha: 700,
  uzinha: 1050, vespa: 1250, sussurro: 1400, costureira: 1500, vagalume: 1600, liquidificador: 1700, pipoqueira: 2100, tijolao: 2350,
  'pao-duro': 2050, bezerro: 2250, tabuada: 2600, 'tres-marias': 2700, 'quatro-queijos': 2800, cabuloso: 2900, zarolho: 3000, plasmatico: 3100, trombone: 5200,
  'sal-grosso': 1050, serrada: 1100, 'lanca-confete': 1200, bacamarte: 1300, 'tres-canos': 1700, 'sai-da-frente': 1800, tamborzao: 2000,
  chumbinho: 1700, arpao: 3200, 'laser-de-gato': 3300, 'dedo-duro': 3700, curiosa: 4000, aposentadoria: 4750, 'luneta-da-nasa': 5500,
  bexiga: 700, ovada: 2200, caramuru: 3400, pasteleira: 4200, supernova: 4500, melanciao: 4800, rojao: 5000,
  estilingue: 900, zarabatana: 1300, 'arco-de-bambu': 1800, arco: 2400, besta: 2600, 'arco-iris': 3300,
  bombinha: 150, paparazzi: 200, abacate: 300, 'busca-pe': 300, limao: 350, 'bolinha-de-plasma': 350, globo: 500, jaca: 700,
  mola: 200, cafezinho: 200, extintor: 200, 'cama-elastica': 200, 'gelo-seco': 300, desentupidor: 300, marmita: 400, feijoada: 800,
  'refri-com-menta': 250, energetico: 300, berrante: 300, ralo: 400, atalho: 500,
};

const PRICES = new Map(Object.entries(COST).map(([id, price]) => [weaponIndex(id), price]));

/** Quanto vale matar com cada tipo de arma. Quanto pior a arma, mais paga. */
export const BOUNTY: Record<WeaponKind, number> = {
  pistola: 300, submetralhadora: 600, fuzil: 300, escopeta: 900, sniper: 100, lançador: 100, arco: 600, faca: 1500, granada: 300, bugiganga: 300, cenário: 300,
};

/** O que não é arma viaja pela rede como número negativo. */
export const GEAR = { vest: -1, helmet: -2, pliers: -3 } as const;
export const GEAR_INFO = [
  { item: GEAR.vest, name: 'colete', about: 'segura boa parte do dano no corpo. gasta com o uso.' },
  { item: GEAR.helmet, name: 'colete e capacete', about: 'o capacete protege a cabeça também.' },
  { item: GEAR.pliers, name: 'alicate', about: 'desarma a bombona na metade do tempo.' },
] as const;
const VEST = 650;
const HELMET = 350;
const PLIERS = 400;

export interface Armor {
  /** De 0 a 100. */
  vest: number;
  helmet: boolean;
}

export const FULL_VEST = 100;

/** Preço de um item pra quem já tem esta proteção, ou null se não está à venda. Com o colete inteiro, o capacete sai avulso. */
export function priceOf(item: number, armor: Armor): number | null {
  if (item === GEAR.vest) return VEST;
  if (item === GEAR.helmet) return armor.vest >= FULL_VEST ? HELMET : VEST + HELMET;
  if (item === GEAR.pliers) return PLIERS;
  return PRICES.get(item) ?? null;
}

/** Parte do dano que passa pelo colete. */
const PIERCE: Record<WeaponKind, number> = {
  pistola: 0.6, submetralhadora: 0.6, fuzil: 0.75, escopeta: 0.6, sniper: 0.95, lançador: 0.65, arco: 0.8, faca: 0.85, granada: 0.6, bugiganga: 0.6, cenário: 0.75,
};
/** Quanto o colete gasta pra cada ponto que segurou. */
const WEAR = 0.5;

/** O dano que sobra depois da proteção, que se gasta junto. */
export function soften(armor: Armor, amount: number, weapon: number, head: boolean): number {
  if (armor.vest <= 0 || (head && !armor.helmet)) return amount;
  const kept = amount * PIERCE[WEAPONS[weapon].kind];
  armor.vest = Math.max(0, armor.vest - Math.ceil((amount - kept) * WEAR));
  if (armor.vest === 0) armor.helmet = false;
  return kept;
}
