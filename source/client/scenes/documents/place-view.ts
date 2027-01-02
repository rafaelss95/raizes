import type { FamilyDocument, TextPlace } from '#source/client/family/family-types';
import type { Camera, ScreenSize } from '#source/client/scenes/camera/camera';
import { clamp } from '#source/client/motion/easing';
import { fitToScreen } from '#source/client/scenes/camera/camera';
import { placeBox } from '#source/client/scenes/documents/place-mark';
import { sheetCamera } from '#source/client/scenes/documents/reading-script';
import { sheetAt } from '#source/client/scenes/documents/sheet-geometry';

const CLOSEST_SHARE = 0.3;
const VIEW_SHARE = 1.16;

export function placeView(
  familyDocument: FamilyDocument,
  places: ReadonlyArray<TextPlace>,
  screen: ScreenSize,
): PlaceView | null {
  const { passages, sheets } = familyDocument;
  for (const place of places) {
    const box = placeBox(familyDocument, place);
    const passage = passages[place.passage];
    if (box != null && passage != null) {
      const page = sheetCamera(sheetAt(sheets, passage.sheet), screen);
      const near = fitToScreen(box, screen, VIEW_SHARE);
      const width = clamp(near.width, page.width * CLOSEST_SHARE, page.width);
      return { camera: { ...near, width }, passageIndex: place.passage, sheetIndex: passage.sheet };
    }
  }
  return null;
}

type PlaceView = { camera: Camera; passageIndex: number; sheetIndex: number };

export type RestingPlace = { passageIndex: number; sheetIndex: number };
