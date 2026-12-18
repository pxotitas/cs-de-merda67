import { loadText, saveText } from '../browser/storage';

export const SHAPES = ['cruz', 'sem topo', 'xis', 'círculo', 'só ponto'] as const;
export type Shape = (typeof SHAPES)[number];

export interface Crosshair {
  shape: Shape;
  color: string;
  /** Pixels: comprimento de cada risco, grossura e buraco do meio. */
  size: number;
  thick: number;
  gap: number;
  /** De 0 a 100. */
  opacity: number;
  dot: boolean;
  outline: boolean;
  /** Abre quando a arma espalha. */
  dynamic: boolean;
}

export const LIMITS = { size: [1, 30], thick: [1, 8], gap: [0, 20], opacity: [20, 100] } as const;
export type Measure = keyof typeof LIMITS;

const KEY = 'crosshair';
export const DEFAULT_CROSSHAIR: Crosshair = { shape: 'cruz', color: '#5dff4f', size: 9, thick: 2, gap: 4, opacity: 100, dot: false, outline: true, dynamic: true };

export function cleanCrosshair(data: unknown): Crosshair {
  const saved = (typeof data === 'object' && data !== null ? data : {}) as Partial<Crosshair>;
  const measure = (key: Measure) => {
    const value = saved[key];
    return typeof value === 'number' && Number.isFinite(value) ? Math.min(LIMITS[key][1], Math.max(LIMITS[key][0], value)) : DEFAULT_CROSSHAIR[key];
  };
  const toggle = (key: 'dot' | 'outline' | 'dynamic') => (typeof saved[key] === 'boolean' ? saved[key] : DEFAULT_CROSSHAIR[key]);
  return {
    shape: SHAPES.find((shape) => shape === saved.shape) ?? DEFAULT_CROSSHAIR.shape,
    color: typeof saved.color === 'string' && /^#[0-9a-f]{6}$/i.test(saved.color) ? saved.color : DEFAULT_CROSSHAIR.color,
    size: measure('size'), thick: measure('thick'), gap: measure('gap'), opacity: measure('opacity'),
    dot: toggle('dot'), outline: toggle('outline'), dynamic: toggle('dynamic'),
  };
}

export function loadCrosshair(): Crosshair {
  try {
    return cleanCrosshair(JSON.parse(loadText(KEY) ?? 'null'));
  } catch {
    return DEFAULT_CROSSHAIR;
  }
}

export const saveCrosshair = (crosshair: Crosshair): void => saveText(KEY, JSON.stringify(crosshair));

/** Texto curto pra mandar a mira pros amigos. */
export function toCode({ shape, color, size, thick, gap, opacity, dot, outline, dynamic }: Crosshair): string {
  return [SHAPES.indexOf(shape), color.slice(1), size, thick, gap, opacity, Number(dot) + Number(outline) * 2 + Number(dynamic) * 4].join('-');
}

export function fromCode(code: string): Crosshair | null {
  const parts = code.trim().split('-');
  const numbers = [0, 2, 3, 4, 5, 6].map((i) => Number(parts[i]));
  if (parts.length !== 7 || !/^[0-9a-f]{6}$/i.test(parts[1]) || !numbers.every(Number.isFinite) || !SHAPES[numbers[0]]) return null;
  const [shape, size, thick, gap, opacity, flags] = numbers;
  return cleanCrosshair({ shape: SHAPES[shape], color: `#${parts[1]}`, size, thick, gap, opacity, dot: (flags & 1) > 0, outline: (flags & 2) > 0, dynamic: (flags & 4) > 0 });
}

const SVG = 'http://www.w3.org/2000/svg';
const ARMS = ['up', 'down', 'left', 'right'] as const;

/** Desenha no svg, com o meio em 0,0 e um pixel por unidade. Os riscos andam com a variável --gap. */
export function drawCrosshair(svg: SVGElement, { shape, color, size, thick, gap, opacity, dot, outline }: Crosshair): void {
  const make = (tag: string, attributes: Record<string, string | number>) => {
    const element = document.createElementNS(SVG, tag);
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
    return element;
  };
  const parts: Element[] = [];
  const half = thick / 2;
  if (shape === 'cruz' || shape === 'sem topo' || shape === 'xis') {
    const boxes = { up: [-half, -gap - size, thick, size], down: [-half, gap, thick, size], left: [-gap - size, -half, size, thick], right: [gap, -half, size, thick] };
    for (const arm of ARMS) {
      if (arm === 'up' && shape === 'sem topo') continue;
      const [x, y, width, height] = boxes[arm];
      parts.push(make('rect', { x, y, width, height, class: arm }));
    }
  }
  if (shape === 'círculo') {
    if (outline) parts.push(make('circle', { r: gap + size / 2, class: 'round edge', 'stroke-width': thick + 1.6 }));
    parts.push(make('circle', { r: gap + size / 2, class: 'round', 'stroke-width': thick }));
  }
  if (dot || shape === 'só ponto') {
    const side = shape === 'só ponto' ? Math.max(thick, size / 2) : thick;
    parts.push(make('rect', { x: -side / 2, y: -side / 2, width: side, height: side }));
  }
  const group = make('g', shape === 'xis' ? { transform: 'rotate(45)' } : {});
  group.append(...parts);
  svg.replaceChildren(group);
  svg.classList.toggle('outlined', outline);
  svg.style.setProperty('--ink', color);
  svg.style.opacity = String(opacity / 100);
}
