import { LOCK_RANGE, OPACITY_RANGE, SCALE_RANGE, SENSITIVITY_RANGE, type TouchLayout } from '../input/touchLayout';
import type { TouchPad } from '../input/touchPad';
import { find } from './dom';

/** Opções dos controles de toque, na página de controles. */
export class TouchForm {
  private readonly scale = this.slider('#touch-scale', SCALE_RANGE, (scale) => ({ scale }));
  private readonly sensitivity = this.slider('#touch-sensitivity', SENSITIVITY_RANGE, (sensitivity) => ({ sensitivity }));
  private readonly opacity = this.slider('#touch-opacity', OPACITY_RANGE, (opacity) => ({ opacity }));
  private readonly lockRange = this.slider('#touch-lock-range', LOCK_RANGE, (lockRange) => ({ lockRange }), 1);
  private readonly targetLock = find<HTMLInputElement>('#touch-target-lock');
  private readonly assist = find<HTMLInputElement>('#touch-assist');

  constructor(private readonly pad: TouchPad) {
    this.assist.addEventListener('change', () => this.change({ assist: this.assist.checked }));
    this.targetLock.addEventListener('change', () => this.change({ targetLock: this.targetLock.checked }));
    find('#touch-arrange').addEventListener('click', () => pad.edit(true));
    this.show();
  }

  private slider(id: string, [min, max]: readonly [number, number], part: (value: number) => Partial<TouchLayout>, step = 0.05): HTMLInputElement {
    const input = find<HTMLInputElement>(id);
    Object.assign(input, { min, max, step });
    input.addEventListener('input', () => this.change(part(input.valueAsNumber)));
    return input;
  }

  private change(part: Partial<TouchLayout>): void {
    this.pad.setLayout({ ...this.pad.layout, ...part });
    this.show();
  }

  show(): void {
    const { scale, sensitivity, opacity, lockRange, targetLock, assist } = this.pad.layout;
    for (const [input, value] of [[this.scale, scale], [this.sensitivity, sensitivity], [this.opacity, opacity]] as const) {
      input.valueAsNumber = value;
      find(`output[for="${input.id}"]`).textContent = `${Math.round(value * 100)}%`;
    }
    this.lockRange.valueAsNumber = lockRange;
    find('output[for="touch-lock-range"]').textContent = `${Math.round(lockRange)} m`;
    this.assist.checked = assist;
    this.targetLock.checked = targetLock;
  }
}
