import { beforeEach, expect, test, vi } from 'vitest';
import { elementOf } from '#source/client/page/dom';
import { canvasContext, canvasOf, drawingScale } from '#source/client/scenes/camera/canvas-frame';
import { MissingCanvasError } from '#source/errors/missing-canvas-error';
import { pageCanvas, showFakePage } from '#tests/client/scenes/fakes/fake-page';

beforeEach(() => {
  showFakePage();
});

test('refuses to draw without a canvas', () => {
  expect(() => canvasOf(elementOf('person-panel', HTMLElement))).toThrow(MissingCanvasError);
  vi.spyOn(pageCanvas('journey'), 'getContext').mockReturnValue(null);
  const canvas = canvasOf(elementOf('journey', HTMLElement));
  expect(() => canvasContext(canvas)).toThrow(MissingCanvasError);
});

test('draws one pixel for each point when the screen tells nothing', () => {
  expect(drawingScale(2)).toBe(2);
  vi.stubGlobal('devicePixelRatio', 0);
  expect(drawingScale(2)).toBe(1);
});
