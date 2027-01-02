import type { Box, DocumentSheet } from '#source/client/family/family-types';
import type { CanvasBrush } from '#source/client/scenes/camera/canvas-frame';
import type { SheetSource } from '#source/client/scenes/documents/sheet-pictures';
import { onSheet } from '#source/client/scenes/documents/sheet-geometry';
import { pictureWidth } from '#source/client/scenes/documents/sheet-pictures';

const BEND = 0.05;
const GROWTH = 0.1;
const OVERLAP = 0.8;
const SLICE_COUNT = 110;

export function drawPageTurn({ context }: CanvasBrush, { from, progress, to }: PageTurn): void {
  const isForward = to.index > from.index;
  const turned = isForward ? progress : 1 - progress;
  const [front, back] = isForward ? [from, to] : [to, from];
  drawSheet({ context }, front, [0, 0, front.sheet.spine, front.sheet.height]);
  drawSheet({ context }, back, [back.sheet.spine, 0, back.sheet.width, back.sheet.height]);
  const angle = turned * Math.PI;
  const isFrontShown = Math.cos(angle) > 0;
  const leaf = turningLeaf(isFrontShown ? front : back, isFrontShown, angle);
  const { sheet } = isFrontShown ? front : back;
  const axis = onSheet(sheet, sheet.spine);
  const { height, shade, top, width } = leaf;
  Object.assign(context, { fillStyle: shadow(0.42 * shade) });
  context.fillRect(axis - (isFrontShown ? 0 : width), top, width, height);
  for (let index = 0; index < SLICE_COUNT; index += 1) {
    drawSlice({ context }, leaf, { axis, index });
  }
}

export function drawSheet(
  { context }: CanvasBrush,
  { image, sheet }: SheetPicture,
  [startX, startY, endX, endY]: Box = [0, 0, sheet.width, sheet.height],
): void {
  const factor = pictureWidth(image) / sheet.width;
  const width = endX - startX;
  const height = endY - startY;
  context.drawImage(
    image,
    startX * factor,
    startY * factor,
    width * factor,
    height * factor,
    onSheet(sheet, startX),
    startY,
    width,
    height,
  );
}

function drawSlice({ context }: CanvasBrush, leaf: TurningLeaf, { axis, index }: Slice): void {
  const { factor, height, image, isFrontShown, openness, shade, spine, top, width } = leaf;
  const sliceStart = index / SLICE_COUNT;
  const sliceEnd = (index + 1) / SLICE_COUNT;
  const direction = isFrontShown ? 1 : -1;
  const edgeAt = (share: number): number => {
    const bend = share * Math.abs(openness) + Math.sin(share * Math.PI) * BEND * shade;
    return axis + direction * bend * width;
  };
  const grownHeight = height * (1 + GROWTH * shade * sliceEnd);
  const left = Math.min(edgeAt(sliceStart), edgeAt(sliceEnd)) - OVERLAP;
  const sliceWidth = Math.abs(edgeAt(sliceEnd) - edgeAt(sliceStart)) + OVERLAP * 2;
  const sliceTop = top + height / 2 - grownHeight / 2;
  context.drawImage(
    image,
    (isFrontShown ? spine + sliceStart * width : spine - sliceEnd * width) * factor,
    top * factor,
    (width / SLICE_COUNT) * factor,
    height * factor,
    left,
    sliceTop,
    sliceWidth,
    grownHeight,
  );
  const darkness = isFrontShown ? 0.4 * sliceEnd : 0.34 * (1 - sliceEnd * 0.5);
  Object.assign(context, { fillStyle: shadow(darkness * shade) });
  context.fillRect(left, sliceTop, sliceWidth, grownHeight);
}

function shadow(opacity: number): string {
  return `rgba(0,0,0,${String(opacity)})`;
}

function turningLeaf(
  { image, sheet }: SheetPicture,
  isFrontShown: boolean,
  angle: number,
): TurningLeaf {
  const [startX, top, endX, bottom] = sheet.page;
  return {
    factor: pictureWidth(image) / sheet.width,
    height: bottom - top,
    image,
    isFrontShown,
    openness: Math.cos(angle),
    shade: Math.sin(angle),
    spine: sheet.spine,
    top,
    width: Math.abs((isFrontShown ? endX : startX) - sheet.spine),
  };
}

export type PageTurn = { from: SheetPicture; progress: number; to: SheetPicture };

export type SheetPicture = { image: SheetSource; index: number; sheet: DocumentSheet };

type Slice = { axis: number; index: number };

type TurningLeaf = {
  factor: number;
  height: number;
  image: SheetSource;
  isFrontShown: boolean;
  openness: number;
  shade: number;
  spine: number;
  top: number;
  width: number;
};
