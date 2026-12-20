/** Números pequenos e listas curtas cabem num byte só. Os outros levam uma marca na frente. */
const SMALL = 0xa0;
const SHORT_LIST = 0xc0;
const NULL = 0xc0;
const INTEGER = 0xc1;
const THOUSANDTHS = 0xc2;
const TEN_THOUSANDTHS = 0xc3;
const DOUBLE = 0xc4;
const LIST = 0xc5;
const RECORD = 0xc6;
const LARGEST = 2 ** 45;
const DEEPEST = 6;

/** Nomes de campo viram um byte. Lista dos dois lados: mudou aqui, aumente PROTOCOL_VERSION. */
const FIELDS = [
  'epoch', 'tick', 'ack', 'respawn', 'self', 'others', 'news', 'snacks', 'flying', 'blasts', 'broken', 'knocks', 'drops',
  'match', 'wrath', 'bomb', 'shop', 'guns', 'flags', 'pets', 'cars', 'race', 'nextbot', 'strollers', 'ping', 'seen', 'commands',
] as const;
const CODES = new Map<string, number>(FIELDS.map((name, i) => [name, i]));

const scratch = new DataView(new ArrayBuffer(64 * 1024));

/** Estado da partida em binário, umas três vezes menor que em JSON. Todo número volta exatamente igual. */
export function encode(value: unknown): ArrayBuffer {
  let at = 0;
  const byte = (n: number) => scratch.setUint8(at++, n);
  const whole = (n: number) => {
    // Zigue-zague: o sinal vai no último bit, e número pequeno continua pequeno.
    let rest = n < 0 ? -n * 2 - 1 : n * 2;
    for (; rest >= 128; rest = Math.floor(rest / 128)) byte((rest % 128) | 128);
    byte(rest);
  };
  const number = (n: number) => {
    const scaled = (tag: number, scale: number) => {
      const steps = Math.round(n * scale);
      if (Math.abs(steps) > LARGEST || steps / scale !== n) return false;
      byte(tag);
      whole(steps);
      return true;
    };
    if (Number.isInteger(n) && n >= 0 && n < SMALL) byte(n);
    else if (!scaled(INTEGER, 1) && !scaled(THOUSANDTHS, 1e3) && !scaled(TEN_THOUSANDTHS, 1e4)) {
      byte(DOUBLE);
      scratch.setFloat64(at, n);
      at += 8;
    }
  };
  const write = (data: unknown) => {
    if (typeof data === 'number') number(data);
    else if (Array.isArray(data)) {
      if (data.length < SHORT_LIST - SMALL) byte(SMALL + data.length);
      else {
        byte(LIST);
        whole(data.length);
      }
      data.forEach(write);
    } else if (typeof data === 'object' && data !== null) {
      const entries = Object.entries(data);
      byte(RECORD);
      byte(entries.length);
      for (const [name, content] of entries) {
        const code = CODES.get(name);
        if (code === undefined) throw new Error(`campo sem código: ${name}`);
        byte(code);
        write(content);
      }
    } else byte(NULL);
  };
  write(value);
  return scratch.buffer.slice(0, at);
}

/** Devolve null se vier torto. O conteúdo ainda passa por readSnapshot e readCommands. */
export function decode(data: unknown): unknown {
  if (!(data instanceof ArrayBuffer)) return null;
  const view = new DataView(data);
  let at = 0;
  const byte = () => view.getUint8(at++);
  const whole = () => {
    let total = 0;
    let scale = 1;
    for (let part = 128; part >= 128; scale *= 128) {
      part = byte();
      total += (part & 127) * scale;
      if (scale > 2 ** 50) throw new RangeError('número comprido demais');
    }
    return total % 2 ? -(total + 1) / 2 : total / 2;
  };
  const read = (depth: number): unknown => {
    if (depth > DEEPEST) throw new RangeError('fundo demais');
    const tag = byte();
    if (tag < SMALL) return tag;
    if (tag < SHORT_LIST) return list(tag - SMALL, depth);
    switch (tag) {
      case NULL:
        return null;
      case INTEGER:
        return whole();
      case THOUSANDTHS:
        return whole() / 1e3;
      case TEN_THOUSANDTHS:
        return whole() / 1e4;
      case DOUBLE:
        at += 8;
        return view.getFloat64(at - 8);
      case LIST:
        return list(whole(), depth);
      case RECORD:
        return Object.fromEntries(Array.from({ length: byte() }, () => [FIELDS[byte()], read(depth + 1)]));
      default:
        throw new RangeError('marca desconhecida');
    }
  };
  const list = (length: number, depth: number) => {
    // Cada item ocupa pelo menos um byte, então um tamanho mentiroso para aqui.
    if (length < 0 || length > view.byteLength - at) throw new RangeError('lista comprida demais');
    return Array.from({ length }, () => read(depth + 1));
  };
  try {
    return read(0);
  } catch {
    return null;
  }
}
