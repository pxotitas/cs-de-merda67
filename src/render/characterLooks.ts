import { COSTUMES } from './costumes';
import { EGYPT } from './egyptCostumes';
import { PARTY } from './partyCostumes';
import { FIRST_FLOCK } from './flock';
import type { Prop } from './prop';

/** Todos os bichos, na ordem de CHARACTERS. Usam o mesmo corpo e o mesmo lugar de acertar. */
export const FLOCK_LOOKS = { ...FIRST_FLOCK, ...COSTUMES, ...PARTY, ...EGYPT } satisfies Record<string, () => Prop[]>;
