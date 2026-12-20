/** Lado da foto guardada, em pixels. Pequena de propósito: ela mora dentro do banco. */
const SIDE = 128;
const QUALITIES = [0.85, 0.7, 0.5];
/** O banco recusa acima disto. */
const MOST = 20_000;
const BIGGEST_FILE = 15 * 1024 * 1024;

/** Só aceita a imagem embutida que o jogo mesmo gera, nunca um endereço de fora. */
export const isPhoto = (text: unknown): text is string => typeof text === 'string' && text.length <= MOST && /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(text);

/** Que pedaço quadrado do meio usar. */
export function squareOf(width: number, height: number): { x: number; y: number; side: number } {
  const side = Math.min(width, height);
  return { x: (width - side) / 2, y: (height - side) / 2, side };
}

/** Corta o meio e encolhe, aqui no navegador. O arquivo original não sai do computador, nem o local onde a foto foi tirada. */
export async function shrinkPhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('isso não é uma imagem.');
  if (file.size > BIGGEST_FILE) throw new Error('essa imagem é grande demais. tenta uma de até 15 MB.');
  const image = await createImageBitmap(file).catch(() => {
    throw new Error('não consegui abrir essa imagem. tenta uma em jpg ou png.');
  });
  const canvas = Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE });
  const context = canvas.getContext('2d')!;
  const { x, y, side } = squareOf(image.width, image.height);
  context.imageSmoothingQuality = 'high';
  context.fillStyle = '#1b0d0c';
  context.fillRect(0, 0, SIDE, SIDE);
  context.drawImage(image, x, y, side, side, 0, 0, SIDE, SIDE);
  image.close();
  for (const type of ['image/webp', 'image/jpeg']) {
    for (const quality of QUALITIES) {
      const photo = canvas.toDataURL(type, quality);
      if (photo.startsWith(`data:${type}`) && isPhoto(photo)) return photo;
    }
  }
  throw new Error('não consegui encolher essa imagem. tenta outra.');
}
