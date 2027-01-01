import type { DocumentElements } from '#source/client/scenes/documents/document-page';
import type { DocumentReader } from '#source/client/scenes/documents/document-reader';
import type { TextTools } from '#source/client/scenes/documents/text-tools';
import { isShown } from '#source/client/scenes/camera/dialog-motion';
import { ReadingStage } from '#source/client/scenes/documents/reading-stage';
import {
  markTexts,
  placesOf,
  pointTexts,
  selectedElements,
} from '#source/client/scenes/documents/text-places';

const SELECTION_WAIT_IN_MILLISECONDS = 350;

export function listenToPointer({ elements, reader }: ShownDocument): void {
  const { canvas, text } = elements;
  canvas.addEventListener('pointermove', ({ buttons, offsetX, offsetY, pointerType }) => {
    if (pointerType !== 'mouse') {
      return;
    }
    const point = { x: offsetX, y: offsetY };
    reader.pointAt(buttons === 0 ? point : null);
    const isFinished = reader.stage === ReadingStage.FINISHED;
    pointTexts(text, isFinished && buttons === 0 ? reader.lineAt(point) : null);
  });
  canvas.addEventListener('pointerleave', () => {
    reader.pointAt(null);
    pointTexts(text, null);
  });
}

export function listenToSelection(shown: ShownDocument): void {
  const { text, viewer } = shown.elements;
  let changeCount = 0;
  document.addEventListener('selectionchange', () => {
    changeCount += 1;
    const change = changeCount;
    setTimeout(() => {
      const isSettled = change === changeCount && isShown(viewer);
      const selected = isSettled ? selectedElements(text) : [];
      if (selected.length > 0) {
        showPlacedTexts(shown, selected);
      }
    }, SELECTION_WAIT_IN_MILLISECONDS);
  });
}

export function showPlacedTexts(
  { elements, reader, tools }: ShownDocument,
  placed: ReadonlyArray<HTMLElement>,
): void {
  tools.silence();
  markTexts(elements.text, placed);
  reader.showPlaces(placesOf(placed));
}

export type ShownDocument = {
  elements: DocumentElements;
  reader: DocumentReader;
  tools: TextTools;
};
