import { expect, test, vi } from 'vitest';
import { drawSheet } from '#source/client/scenes/print-tree/sheet-canvas';
import { FakeCanvas } from '#tests/client/scenes/fakes/fake-canvas';
import { FakePath } from '#tests/client/scenes/fakes/fake-path';
import { sampleSheet } from '#tests/client/scenes/fakes/sample-sheet';

const WIDTH_IN_PIXELS = 200;

function drawOn(canvas: unknown): void {
  vi.stubGlobal('HTMLCanvasElement', FakeCanvas);
  expect.assert(canvas instanceof HTMLCanvasElement);
  drawSheet(canvas, sampleSheet, WIDTH_IN_PIXELS);
}

test('draws the sheet in the width it is given', () => {
  vi.stubGlobal('Path2D', FakePath);
  const canvas = new FakeCanvas('canvas');
  drawOn(canvas);
  expect(canvas).toMatchObject({ height: 100, width: WIDTH_IN_PIXELS });
  const names = canvas.calls.map(({ name }) => name);
  expect(names.filter((name) => name === 'fill')).toHaveLength(2);
  expect(names.filter((name) => name === 'stroke')).toHaveLength(1);
  expect(names).toContain('transform');
});

test('draws nothing where the device has no canvas', () => {
  FakeCanvas.failingKind = '2d';
  const canvas = new FakeCanvas('canvas');
  drawOn(canvas);
  FakeCanvas.failingKind = null;
  expect(canvas.calls).toStrictEqual([]);
});
