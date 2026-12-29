import { numberOrNull } from '@rafaelss95/toolkit/parsed-number';
import { isViewer } from '#source/client/app/viewer';
import { firstName } from '#source/client/family/names';
import { drawOpeningFrame } from '#source/client/scenes/opening/opening-drawing';
import { distinctPersonCount } from '#source/client/scenes/opening/opening-placement';
import { buildOpeningScene } from '#source/client/scenes/opening/opening-scene';
import { ancestorCountText, ancestorsSentence, shareCopy } from '#source/client/texts/share-texts';

const LOGO_SCALE = 0.25;
const LOGO_WIDTH_IN_PIXELS = 122;
const SETTLED_TIME = 3;
const SERIF_FONT = '"Iowan Old Style", "Palatino Linotype", Palatino, "Noto Serif", Georgia, serif';
const VARIABLE_PATTERN = /var\((--[\w-]+)\)/gu;
const card = { footer: 158, height: 540, margin: 44, scale: 2.5, top: 24, width: 432 };
const logoColors = new Map([
  ['--foliage', '#94bf89'],
  ['--trunk', '#f2c86e'],
]);
const nightColors = [
  [0, '#0c1714'],
  [0.7, '#172a23'],
  [1, '#22382d'],
] as const;
const glowColors = [
  [0, 'rgba(255,196,118,.27)'],
  [0.45, 'rgba(255,176,92,.1)'],
  [1, 'rgba(255,176,92,0)'],
] as const;

export async function drawnShareCard(id: string): Promise<ShareCard> {
  const { height, scale, width } = card;
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const { ancestorCount, picture } = openingPicture(id);
  const who = isViewer(id) ? shareCopy.me : firstName(id);
  const count = ancestorCountText(ancestorCount);
  const sentence = ancestorsSentence(ancestorCount, who);
  const context = canvas.getContext('2d');
  const logo = await loadedLogo();
  if (context != null) {
    context.scale(scale, scale);
    paintBackground(context);
    context.drawImage(picture, 0, 0, width, height);
    paintTexts(context, count, sentence);
    paintLogo(context, logo);
  }
  return { canvas, sentence: count == null ? sentence : `${count} ${sentence}` };
}

function fillGradient(
  context: CanvasRenderingContext2D,
  gradient: CanvasGradient,
  colors: ReadonlyArray<readonly [number, string]>,
): void {
  for (const [offset, color] of colors) {
    gradient.addColorStop(offset, color);
  }
  Object.assign(context, { fillStyle: gradient });
  context.fillRect(0, 0, card.width, card.height);
}

function loadedLogo(): Promise<HTMLImageElement | null> {
  const logo = document.querySelector<SVGSVGElement>('.header-logo');
  if (logo == null) {
    return Promise.resolve(null);
  }
  const viewBox = logo.getAttribute('viewBox') ?? '';
  const sizes = viewBox.split(' ').map((size) => numberOrNull(size) ?? 0);
  const [width = 0, height = 0] = sizes.slice(2);
  const drawing = logo.innerHTML.replaceAll(
    VARIABLE_PATTERN,
    (_variable, name: string) => logoColors.get(name) ?? '',
  );
  const source = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${width * LOGO_SCALE}" height="${height * LOGO_SCALE}">${drawing}</svg>`;
  return new Promise((resolve) => {
    const image = new Image();
    image.addEventListener('load', () => {
      resolve(image);
    });
    image.addEventListener('error', () => {
      resolve(null);
    });
    image.src = `data:image/svg+xml,${encodeURIComponent(source)}`;
  });
}

function openingPicture(id: string): OpeningPicture {
  const picture = document.createElement('canvas');
  const stage = { ...card, canvas: picture };
  const scene = buildOpeningScene(id, stage);
  drawOpeningFrame(scene, scene.arrival + SETTLED_TIME, stage);
  return { ancestorCount: distinctPersonCount(scene.nodes) - 1, picture };
}

function paintBackground(context: CanvasRenderingContext2D): void {
  const { height, width } = card;
  const middle = { x: width / 2, y: height * 0.6 };
  fillGradient(context, context.createLinearGradient(0, 0, 0, height), nightColors);
  fillGradient(
    context,
    context.createRadialGradient(middle.x, middle.y, 0, middle.x, middle.y, 330),
    glowColors,
  );
}

function paintLogo(context: CanvasRenderingContext2D, logo: HTMLImageElement | null): void {
  if (logo != null) {
    const height = (LOGO_WIDTH_IN_PIXELS * logo.height) / logo.width;
    const left = (card.width - LOGO_WIDTH_IN_PIXELS) / 2;
    context.drawImage(logo, left, card.height - 8 - height, LOGO_WIDTH_IN_PIXELS, height);
  }
}

function paintTexts(
  context: CanvasRenderingContext2D,
  count: string | null,
  sentence: string,
): void {
  Object.assign(context, { textAlign: 'center', textBaseline: 'alphabetic' });
  if (count != null) {
    Object.assign(context, { shadowBlur: 26 * card.scale, shadowColor: 'rgba(243,190,100,.75)' });
    writeLine(context, count, { color: '#ffe3a8', size: 60, y: card.height - 98 });
    Object.assign(context, { shadowBlur: 0 });
  }
  writeLine(context, sentence, { color: '#f6eedd', size: 25, y: card.height - 68 });
}

function writeLine(
  context: CanvasRenderingContext2D,
  text: string,
  { color, size, y }: LineStyle,
): void {
  Object.assign(context, { font: `600 ${size}px ${SERIF_FONT}` });
  const fitting = Math.min(1, (card.width - card.margin) / context.measureText(text).width);
  Object.assign(context, { fillStyle: color, font: `600 ${size * fitting}px ${SERIF_FONT}` });
  context.fillText(text, card.width / 2, y);
}

type LineStyle = { color: string; size: number; y: number };

type OpeningPicture = { ancestorCount: number; picture: HTMLCanvasElement };

export type ShareCard = { canvas: HTMLCanvasElement; sentence: string };
