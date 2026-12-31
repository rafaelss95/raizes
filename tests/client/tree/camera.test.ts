import { beforeEach, expect, test, vi } from 'vitest';
import { measureTextScale } from '#source/client/page/text-scale';
import { moveCamera, settleCamera } from '#source/client/tree/camera';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf, pageRoot } from '#tests/client/controls/fakes/controls-page';
import { placeAt } from '#tests/client/scenes/fakes/place';

const SETTLED_IN_MILLISECONDS = 600;
const place = placeAt(4, 6);

function cameraTransform(): string | undefined {
  return controlOf('camera').style.transform;
}

function drawnTransform(): string | undefined {
  return controlOf('world').style.transform;
}

beforeEach(() => {
  openWholePage();
  moveCamera({ scale: 1, ...placeAt(0, 0) }, false);
  settleCamera();
});

test('stretches what is drawn while the zoom moves, and draws again once it stops', () => {
  moveCamera({ ...place, scale: 2 }, false);
  expect(cameraTransform()).toBe('translate(4px,6px) scale(2)');
  expect(drawnTransform()).toBe('scale(1)');
  vi.advanceTimersByTime(SETTLED_IN_MILLISECONDS);
  expect(cameraTransform()).toBe('translate(4px,6px) scale(1)');
  expect(drawnTransform()).toBe('scale(2)');
});

test('waits for the last of the moves before it draws again', () => {
  moveCamera({ ...place, scale: 1.5 }, false);
  vi.advanceTimersByTime(100);
  moveCamera({ ...place, scale: 2 }, false);
  vi.advanceTimersByTime(100);
  expect(drawnTransform()).toBe('scale(1)');
  vi.advanceTimersByTime(SETTLED_IN_MILLISECONDS);
  expect(drawnTransform()).toBe('scale(2)');
});

test.each([
  { drawn: 'scale(4)', scale: 4 },
  { drawn: 'scale(0.3125)', scale: 0.5 },
])('draws at once when the stretch goes too far, at $scale', ({ drawn, scale }) => {
  moveCamera({ ...place, scale }, false);
  expect(drawnTransform()).toBe(drawn);
});

test('draws for the smaller zoom before it moves there', () => {
  moveCamera({ ...place, scale: 0.5 }, true);
  expect(controlOf('camera').classList.contains('still')).toBe(false);
  expect(drawnTransform()).toBe('scale(0.5)');
  expect(cameraTransform()).toBe('translate(4px,6px) scale(1)');
});

test('draws the tree at the same size when the text of the page is larger', () => {
  pageRoot().style.fontSize = '20px';
  measureTextScale();
  moveCamera({ ...place, scale: 1 }, false);
  settleCamera();
  expect(drawnTransform()).toBe('scale(0.8)');
  expect(cameraTransform()).toBe('translate(4px,6px) scale(1)');
});
