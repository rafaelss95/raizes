import type { BrandEmblem } from '#source/client/scenes/book-film/brand-tree';
import type { Area, Sheet } from '#source/client/scenes/book-film/sheets';
import { bookPage } from '#source/client/scenes/book-film/book-volume';
import { fillEmblem } from '#source/client/scenes/book-film/brand-tree';
import { TREE_SIDE } from '#source/client/scenes/book-film/sap-map';
import { addGrain, blankSheet, spreadColors } from '#source/client/scenes/book-film/sheets';

const leatherColors = ['#6b3a1c', '#4d2712', '#2f160a'];
const goldColors = ['#d9a94f', '#fff0bd', '#d9a94f', '#9a6a22', '#d9a94f'];
const lineBases = [208.59, 228.37];
const emblemArea: Area = { height: 130, width: 130, x: 25.25, y: 39.2 };

export function createdCovers(look: CoverLook, emblem: BrandEmblem): Covers {
  const bare = leatherSheet(look);
  const finished = leatherSheet(look);
  const { context } = finished;
  engraveTitle(context, look);
  engrave(context, () => {
    context.translate(emblemArea.x, emblemArea.y);
    context.scale(emblemArea.width / TREE_SIDE, emblemArea.height / TREE_SIDE);
    fillEmblem(context, emblem);
  });
  return { bare, finished };
}

function engrave(context: CanvasRenderingContext2D, draw: () => void): void {
  const { height, width } = bookPage;
  const shine = spreadColors(context.createLinearGradient(0, 0, width, height), goldColors);
  const passes = [
    { color: 'rgb(0 0 0/.55)', x: 0.7, y: 0.9 },
    { color: 'rgb(255 244 210/.35)', x: -0.4, y: -0.5 },
    { color: shine, x: 0, y: 0 },
  ];
  for (const { color, x, y } of passes) {
    context.save();
    context.translate(x, y);
    Object.assign(context, { fillStyle: color, strokeStyle: color });
    draw();
    context.restore();
  }
}

function engraveTitle(
  context: CanvasRenderingContext2D,
  { fontFamily, titleLines }: CoverLook,
): void {
  const { height, width } = bookPage;
  engrave(context, () => {
    const font = `600 ${String(width * 0.098)}px ${fontFamily}`;
    Object.assign(context, { font, textAlign: 'center' });
    for (const [index, line] of titleLines.entries()) {
      context.fillText(line, width / 2 + 4.5, lineBases[index] ?? height, width - 42);
    }
  });
}

function leatherSheet({ scale }: CoverLook): Sheet {
  const { height, width } = bookPage;
  const sheet = blankSheet(bookPage, scale);
  const { context } = sheet;
  context.fillStyle = spreadColors(
    context.createLinearGradient(0, 0, width, height),
    leatherColors,
  );
  context.fillRect(0, 0, width, height);
  addGrain(sheet, 0.16);
  context.fillStyle = 'rgb(0 0 0/.22)';
  context.fillRect(8, 0, 1.6, height);
  context.fillStyle = 'rgb(255 255 255/.1)';
  context.fillRect(9.8, 0, 0.8, height);
  engrave(context, () => {
    context.lineWidth = 1.2;
    context.strokeRect(17, 8, width - 25, height - 16);
    context.lineWidth = 0.5;
    context.strokeRect(20, 11, width - 31, height - 22);
  });
  return sheet;
}

export type CoverLook = { fontFamily: string; scale: number; titleLines: ReadonlyArray<string> };

export type Covers = { bare: Sheet; finished: Sheet };
