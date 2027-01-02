import { expect, test } from 'vitest';
import { readViewSize, viewSize } from '#source/client/tree/view-size';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf } from '#tests/client/controls/fakes/controls-page';

test('keeps the size of the screen until it is read again', () => {
  openWholePage();
  const { bounds } = controlOf('viewport');
  const before = { ...viewSize() };
  Object.assign(bounds, { width: 412 });
  expect(viewSize()).toStrictEqual(before);
  readViewSize();
  expect(viewSize()).toStrictEqual({ ...before, width: 412 });
});
