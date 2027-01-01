import type { FamilyDocument } from '#source/client/family/family-types';
import type { Point } from '#source/client/motion/curves';
import type { PlacedCamera } from '#source/client/scenes/camera/camera';
import type { LinePlace } from '#source/client/scenes/documents/reading-script';
import { lineBounds, lineEdgesAt } from '#source/client/scenes/documents/sheet-geometry';

const NAME_MARGIN_IN_PIXELS = 8;

export function lineAt(
  { passages }: FamilyDocument,
  sheetIndex: number,
  { x, y }: Point,
): LinePlace | null {
  for (const [passageIndex, { lines, sheet }] of passages.entries()) {
    const lineIndex = lines.findIndex(({ box }) => {
      const { bottom, top } = lineEdgesAt(box, x);
      const { endX, startX } = lineBounds(box);
      return x > startX && x < endX && y > top && y < bottom;
    });
    if (sheet === sheetIndex && lineIndex !== -1) {
      return { lineIndex, passageIndex };
    }
  }
  return null;
}

export function nameAt(
  { passages }: FamilyDocument,
  sheetIndex: number,
  { x, y }: Point,
): string | null {
  const lines = passages.flatMap((passage) => (passage.sheet === sheetIndex ? passage.lines : []));
  for (const { box, names = [] } of lines) {
    const { bottom, top } = lineEdgesAt(box, x);
    const name = names.find(({ end, start }) => x > start && x < end);
    if (name != null && y > top - NAME_MARGIN_IN_PIXELS && y < bottom + NAME_MARGIN_IN_PIXELS) {
      return name.personId;
    }
  }
  return null;
}

export function pointOnSheet(point: Point, { camera, offset, screenWidth }: SheetView): Point {
  const scale = screenWidth / camera.width;
  return {
    x: camera.x + (point.x - screenWidth / 2) / scale - offset,
    y: camera.y + (point.y - camera.middle) / scale,
  };
}

type SheetView = { camera: PlacedCamera; offset: number; screenWidth: number };
