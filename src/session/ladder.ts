import { weaponIndex, type Loadout } from '../sim/weapons';

/** A ordem das armas da escadinha. Cada morte sobe um degrau, e a faca no fim fecha o round. */
export const LADDER = ['quatro-queijos', 'cabuloso', 'costureira', 'vespa', 'sai-da-frente', 'serrada', 'zarolho', 'dedo-duro', 'pasteleira', 'rojao', 'arco', 'marretinha', 'cuspideira', 'peixeira'].map(weaponIndex);
const KNIFE = weaponIndex('peixeira');

/** Corrida de armas: cada um no seu degrau. Só o host usa. */
export class Ladder {
  private readonly steps = new Map<number, number>();

  stepOf(id: number): number {
    return this.steps.get(id) ?? 0;
  }

  /** Só a arma do degrau e a faca: repetir a mesma arma nos outros lugares deixa eles vazios. */
  loadoutOf(id: number): Loadout {
    const weapon = LADDER[Math.min(this.stepOf(id), LADDER.length - 1)];
    return [weapon, weapon, KNIFE, weapon, weapon];
  }

  /** A morte conta se foi com a arma do degrau. Devolve true se subiu. */
  climb(id: number, weapon: number): boolean {
    if (weapon !== LADDER[this.stepOf(id)]) return false;
    this.steps.set(id, this.stepOf(id) + 1);
    return true;
  }

  finished(id: number): boolean {
    return this.stepOf(id) >= LADDER.length;
  }
}
