import { isViewer } from '#source/client/app/viewer';
import { brandDrawing } from '#source/client/design-system/brand-drawing';
import { firstName } from '#source/client/family/names';
import { newCanvas } from '#source/client/scenes/camera/canvas-frame';
import { drawOpeningFrame } from '#source/client/scenes/opening/opening-drawing';
import { distinctPersonCount } from '#source/client/scenes/opening/opening-placement';
import { buildOpeningScene } from '#source/client/scenes/opening/opening-scene';
import { ancestorCountText, ancestorsSentence, shareCopy } from '#source/client/texts/share-texts';

const LOGO_WIDTH_IN_PIXELS = 122;
const SETTLED_TIME = 3;
const SERIF_FONT = '"Iowan Old Style", "Palatino Linotype", Palatino, "Noto Serif", Georgia, serif';
const card = { footer: 158, height: 540, margin: 44, scale: 2.5, top: 24, width: 432 };
const logoColors = { foliage: '#94bf89', trunk: '#f2c86e' };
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

export function drawnShareCard(id: string): ShareCard {
  const { height, scale, width } = card;
  const canvas = newCanvas({ height: height * scale, width: width * scale });
  const { ancestorCount, picture } = openingPicture(id);
  const who = isViewer(id) ? shareCopy.me : firstName(id);
  const count = ancestorCountText(ancestorCount);
  const sentence = ancestorsSentence(ancestorCount, who);
  const context = canvas.getContext('2d');
  if (context != null) {
    context.scale(scale, scale);
    paintBackground(context);
    context.drawImage(picture, 0, 0, width, height);
    paintTexts(context, count, sentence);
    paintLogo(context);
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

function openingPicture(id: string): OpeningPicture {
  const picture = newCanvas(card);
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

function paintLogo(context: CanvasRenderingContext2D): void {
  const { area, foliage, trunk, wordmark } = brandDrawing;
  const scale = LOGO_WIDTH_IN_PIXELS / area.width;
  context.save();
  context.translate((card.width - LOGO_WIDTH_IN_PIXELS) / 2, card.height - 8 - area.height * scale);
  context.scale(scale, scale);
  context.translate(-area.left, -area.top);
  for (const [color, paths] of [
    [logoColors.trunk, [...trunk, wordmark]],
    [logoColors.foliage, foliage],
  ] as const) {
    Object.assign(context, { fillStyle: color });
    for (const path of paths.map((outline) => new Path2D(outline))) {
      context.fill(path);
    }
  }
  context.restore();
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
