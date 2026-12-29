import { beforeEach, expect, test } from 'vitest';
import type { SheetPicture } from '#source/client/scenes/documents/sheet-drawing';
import { elementOf } from '#source/client/page/dom';
import { canvasContext, canvasOf } from '#source/client/scenes/camera/canvas-frame';
import { drawPageTurn } from '#source/client/scenes/documents/sheet-drawing';
import { pageCanvas, showFakePage } from '#tests/client/scenes/fakes/fake-page';
import { sampleDocument } from '#tests/support/scene-family';

const SPINE = 500;

function pictureOf(index: number): SheetPicture {
  const sheet = sampleDocument.sheets[index];
  expect.assert(sheet != null);
  return { image: new Image(), index, sheet: { ...sheet, spine: SPINE } };
}

beforeEach(() => {
  showFakePage();
});

test.each([
  { from: 0, leafStart: 1000, to: 1 },
  { from: 1, leafStart: 500, to: 0 },
])('lands the leaf beside the spine of page $to', ({ from, leafStart, to }) => {
  const context = canvasContext(canvasOf(elementOf('document', HTMLElement)));
  drawPageTurn({ context }, { from: pictureOf(from), progress: 1, to: pictureOf(to) });
  const shadow = pageCanvas('document').calls.find(({ name }) => name === 'fillRect');
  expect(shadow?.values).toStrictEqual([leafStart, 0, SPINE, expect.any(Number)]);
});
