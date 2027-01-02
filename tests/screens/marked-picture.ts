import sharp from 'sharp';

const CHANNEL_COUNT = 3;
const LINE_IN_PIXELS = 3;
const MARGIN_IN_PIXELS = 6;
const SMALLEST_CHANGE = 12;

export async function markedPicture(before: string, after: string): Promise<Buffer> {
  const [old, current] = await Promise.all([pixelsOf(before), pixelsOf(after)]);
  const { height, width } = current;
  const edges = { bottom: 0, left: width, right: 0, top: height };
  for (let row = 0; row < height; row += 1) {
    for (let column = 0; column < width; column += 1) {
      if (!isChanged(old, current, { column, row })) {
        continue;
      }
      edges.bottom = Math.max(edges.bottom, row);
      edges.left = Math.min(edges.left, column);
      edges.right = Math.max(edges.right, column);
      edges.top = Math.min(edges.top, row);
    }
  }
  const left = Math.max(edges.left - MARGIN_IN_PIXELS, LINE_IN_PIXELS);
  const top = Math.max(edges.top - MARGIN_IN_PIXELS, LINE_IN_PIXELS);
  const right = Math.min(edges.right + MARGIN_IN_PIXELS, width - LINE_IN_PIXELS);
  const bottom = Math.min(edges.bottom + MARGIN_IN_PIXELS, height - LINE_IN_PIXELS);
  const outline = `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(height)}"><rect x="${String(left)}" y="${String(top)}" width="${String(Math.max(right - left, 1))}" height="${String(Math.max(bottom - top, 1))}" fill="none" stroke="#e11d1d" stroke-width="${String(LINE_IN_PIXELS)}"/></svg>`;
  return sharp(after)
    .composite([{ input: Buffer.from(outline) }])
    .webp({ quality: 90 })
    .toBuffer();
}

function isChanged(old: Pixels, current: Pixels, { column, row }: PixelPlace): boolean {
  if (column >= old.width || row >= old.height) {
    return true;
  }
  const oldStart = (row * old.width + column) * CHANNEL_COUNT;
  const start = (row * current.width + column) * CHANNEL_COUNT;
  for (let channel = 0; channel < CHANNEL_COUNT; channel += 1) {
    const change = (old.data[oldStart + channel] ?? 0) - (current.data[start + channel] ?? 0);
    if (Math.abs(change) >= SMALLEST_CHANGE) {
      return true;
    }
  }
  return false;
}

async function pixelsOf(path: string): Promise<Pixels> {
  const picture = sharp(path).removeAlpha();
  const { height, width } = await picture.metadata();
  return { data: await picture.raw().toBuffer(), height, width };
}

type PixelPlace = { column: number; row: number };

type Pixels = { data: Buffer; height: number; width: number };
