import type { Box, FamilyDocument, TextPlace } from '#source/client/family/family-types';
import type { CanvasBrush } from '#source/client/scenes/camera/canvas-frame';
import { clamp, smoothStep } from '#source/client/motion/easing';
import { boxOnSheet, lineBounds, sheetAt } from '#source/client/scenes/documents/sheet-geometry';
import { greatest, least } from '#source/domain/extremes';

const HALO_COLOR = 'rgba(20,12,2,0.55)';
const HALO_WIDTH_IN_PIXELS = 7;
const MARK_IN_SECONDS = 0.7;
const RING_COLOR = '#ffb52e';
const RING_WIDTH_IN_PIXELS = 3.5;

export function advancedMark({ places, progress }: PlaceMark, seconds: number): PlaceMark {
  return { places, progress: Math.min(1, progress + seconds / MARK_IN_SECONDS) };
}

export function drawPlaceMark(
  brush: CanvasBrush,
  { mark: { places, progress }, familyDocument, pixel, sheetIndex }: ShownMark,
): void {
  const { context } = brush;
  for (const place of places) {
    const box = placeBox(familyDocument, place);
    if (box == null || familyDocument.passages[place.passage]?.sheet !== sheetIndex) {
      continue;
    }
    const [startX, startY, endX, endY] = box;
    const height = endY - startY;
    const lineCount = place.lastLine - place.firstLine + 1;
    const width = endX - startX;
    const ringLength = (height + width) * 2;
    context.save();
    context.beginPath();
    context.roundRect(startX, startY, width, height, height / 2 / lineCount);
    context.setLineDash([ringLength * smoothStep(clamp(progress)), ringLength]);
    context.strokeStyle = HALO_COLOR;
    context.lineWidth = HALO_WIDTH_IN_PIXELS * pixel;
    context.stroke();
    context.strokeStyle = RING_COLOR;
    context.lineWidth = RING_WIDTH_IN_PIXELS * pixel;
    context.stroke();
    context.restore();
  }
}

export function isMarkedLine(
  places: ReadonlyArray<TextPlace>,
  passageIndex: number,
  lineIndex: number,
): boolean {
  return places.some(
    ({ firstLine, lastLine, passage }) =>
      passage === passageIndex && lineIndex >= firstLine && lineIndex <= lastLine,
  );
}

export function placeBox(
  { passages, sheets }: FamilyDocument,
  { firstLine, lastLine, passage: passageIndex }: TextPlace,
): Box | null {
  const passage = passages[passageIndex];
  const bounds =
    passage?.lines.slice(firstLine, lastLine + 1).map(({ box }) => lineBounds(box)) ?? [];
  if (passage == null || bounds.length === 0) {
    return null;
  }
  const startX = least(bounds.map((line) => line.startX));
  const startY = least(bounds.map((line) => line.startY));
  const endX = greatest(bounds.map((line) => line.endX));
  const endY = greatest(bounds.map((line) => line.endY));
  const margin = ((endY - startY) / bounds.length) * 0.16;
  const around = [startX - margin, startY - margin, endX + margin, endY + margin] as const;
  return boxOnSheet(sheetAt(sheets, passage.sheet), around);
}

export type PlaceMark = { places: ReadonlyArray<TextPlace>; progress: number };

type ShownMark = {
  familyDocument: FamilyDocument;
  mark: PlaceMark;
  pixel: number;
  sheetIndex: number;
};
