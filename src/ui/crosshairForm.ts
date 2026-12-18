import { DEFAULT_CROSSHAIR, drawCrosshair, fromCode, loadCrosshair, saveCrosshair, SHAPES, toCode, type Crosshair, type Measure } from './crosshair';
import { find } from './dom';

const MEASURES: readonly Measure[] = ['size', 'thick', 'gap', 'opacity'];
const TOGGLES = ['dot', 'outline', 'dynamic'] as const;
const COLORS = ['#5dff4f', '#ffe21a', '#ff4f3d', '#4fe8ff', '#ff86f0', '#ffffff'];
const CODE_PLACE = 'cole o código de um amigo';

/** Editor da mira, com a prévia em cima de fundos claros e escuros. */
export class CrosshairForm {
  onChange: (crosshair: Crosshair) => void = () => {};
  value = loadCrosshair();
  private readonly previews = [...document.querySelectorAll<SVGElement>('#crosshair-preview svg')];
  private readonly shapes = find<HTMLElement>('#crosshair-shapes');
  private readonly color = find<HTMLInputElement>('#crosshair-color');
  private readonly code = find<HTMLInputElement>('#crosshair-code');
  private readonly status = find<HTMLElement>('#crosshair-status');

  constructor() {
    this.code.placeholder = CODE_PLACE;
    this.shapes.append(...SHAPES.map((shape) => {
      const label = document.createElement('label');
      const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'crosshair-shape', value: shape });
      input.addEventListener('change', () => this.change({ shape }));
      label.append(input, shape);
      return label;
    }));
    find('#crosshair-colors').prepend(...COLORS.map((color) => {
      const button = Object.assign(document.createElement('button'), { type: 'button', ariaLabel: `cor ${color}` });
      button.style.background = color;
      button.addEventListener('click', () => this.change({ color }));
      return button;
    }));
    this.color.addEventListener('input', () => this.change({ color: this.color.value }));
    for (const key of MEASURES) this.slider(key).addEventListener('input', () => this.change({ [key]: this.slider(key).valueAsNumber }));
    for (const key of TOGGLES) this.toggle(key).addEventListener('change', () => this.change({ [key]: this.toggle(key).checked }));
    find('#crosshair-copy').addEventListener('click', () => {
      const code = toCode(this.value);
      navigator.clipboard.writeText(code).then(() => this.say('código copiado'), () => this.say(`copia aí: ${code}`));
    });
    this.code.addEventListener('change', () => {
      if (!this.code.value.trim()) return;
      const found = fromCode(this.code.value);
      this.code.value = '';
      if (found) this.change(found);
      this.say(found ? 'mira trocada' : 'esse código não é de mira');
    });
    find('#crosshair-reset').addEventListener('click', () => this.change(DEFAULT_CROSSHAIR));
    this.show();
  }

  private readonly slider = (key: Measure) => find<HTMLInputElement>(`#crosshair-${key}`);
  private readonly toggle = (key: (typeof TOGGLES)[number]) => find<HTMLInputElement>(`#crosshair-${key}`);

  private say(text: string): void {
    this.status.textContent = text;
  }

  private change(part: Partial<Crosshair>): void {
    this.value = { ...this.value, ...part };
    saveCrosshair(this.value);
    this.say('');
    this.show();
  }

  /** Recarrega a que está salva, quando a conta traz outra. */
  refresh(): void {
    this.value = loadCrosshair();
    this.show();
  }

  private show(): void {
    for (const svg of this.previews) drawCrosshair(svg, this.value);
    for (const input of this.shapes.querySelectorAll('input')) input.checked = input.value === this.value.shape;
    this.color.value = this.value.color;
    for (const key of MEASURES) {
      this.slider(key).value = String(this.value[key]);
      find<HTMLOutputElement>(`output[for=crosshair-${key}]`).value = key === 'opacity' ? `${this.value[key]}%` : `${this.value[key]} px`;
    }
    for (const key of TOGGLES) this.toggle(key).checked = this.value[key];
    this.onChange(this.value);
  }
}
