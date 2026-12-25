import type { GameMap } from '../../map/types';
import { bosque } from './bosque';
import { churrasqueira } from './churrasqueira';
import { corredorSemFim } from './corredorSemFim';
import { covaRasa } from './covaRasa';
import { curral } from './curral';
import { fosso } from './fosso';
import { geada } from './geada';
import { lajeDoCeu } from './lajeDoCeu';
import { morro } from './morro';
import { oasis } from './oasis';
import { orla } from './orla';
import { quarteirao } from './quarteirao';

/** Pistas do modo kart, da mais fácil pra mais difícil. Não entram nos outros modos. */
export const TRACKS: readonly GameMap[] = [curral, oasis, bosque, orla, quarteirao, morro, fosso, covaRasa, geada, corredorSemFim, churrasqueira, lajeDoCeu];
