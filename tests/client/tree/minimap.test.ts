import { beforeEach, expect, test, vi } from 'vitest';
import { currentCanopy } from '#source/client/tree/canopy-store';
import { viewTransform } from '#source/client/tree/layout-store';
import { zoomIn, zoomOut } from '#source/client/tree/pointer';
import { fitAll, showView } from '#source/client/tree/viewport';
import { openWholePage, personIdsIn } from '#tests/client/app/fakes/whole-page';
import { controlOf, controlsLike } from '#tests/client/controls/fakes/controls-page';
import { placeAt } from '#tests/client/scenes/fakes/place';
import { wideFamily } from '#tests/support/wide-family';

const LINGER_IN_MILLISECONDS = 2500;

function pressMinimap(type: string, left: number, top: number): void {
  controlOf('minimap').fire(type, { clientX: left, clientY: top, pointerId: 1 });
}

function middleOfWorld(): Middle {
  const { scale } = viewTransform;
  const { worldHeight = 0, worldWidth = 0 } = currentCanopy() ?? {};
  return {
    across: (500 - viewTransform.x) / scale / worldWidth,
    down: (300 - viewTransform.y) / scale / worldHeight,
  };
}

function minimapSize(): Middle {
  const { height = '', width = '' } = controlOf('minimap').style;
  return { across: Number(width.replace('px', '')), down: Number(height.replace('px', '')) };
}

beforeEach(() => {
  openWholePage({ family: wideFamily, search: '?reach=complete&branches=duna' });
  Object.assign(controlOf('minimap'), { setPointerCapture: vi.fn<() => void>() });
  showView({ scale: 1, ...placeAt(0, 0) }, false);
});

test('draws a mark for each person', () =>
  expect(controlsLike({ inside: 'minimap-tree', tag: 'rect' })).toHaveLength(
    personIdsIn({ inside: 'world', part: 'card' }).length,
  ));

test('goes to the place that is pressed and follows the finger', () => {
  const size = minimapSize();
  pressMinimap('pointermove', 5, 5);
  expect(viewTransform.x).toBe(0);
  pressMinimap('pointerdown', size.across / 2, size.down / 2);
  expect(middleOfWorld().across).toBeCloseTo(0.5);
  expect(middleOfWorld().down).toBeCloseTo(0.5);
  expect(viewTransform.scale).toBe(1);
  pressMinimap('pointermove', 9999, 9999);
  expect(middleOfWorld().across).toBeCloseTo(1);
  pressMinimap('pointerup', 0, 0);
  pressMinimap('pointermove', 0, 0);
  expect(middleOfWorld().across).toBeCloseTo(1);
});

test('stays for a moment after the tree moves', () => {
  const { classList } = controlOf('minimap');
  expect(classList.contains('in-use')).toBe(false);
  zoomIn();
  vi.advanceTimersByTime(LINGER_IN_MILLISECONDS - 1);
  zoomOut();
  vi.advanceTimersByTime(LINGER_IN_MILLISECONDS - 1);
  expect(classList.contains('in-use')).toBe(true);
  vi.advanceTimersByTime(1);
  expect(classList.contains('in-use')).toBe(false);
});

test('leaves when the whole tree is on the screen', () => {
  const { classList } = controlOf('minimap');
  expect(classList.contains('whole')).toBe(false);
  fitAll();
  expect(classList.contains('whole')).toBe(true);
});

test('measures the screen again when it changes', () => {
  const before = controlOf('minimap-frame').style.width;
  Object.assign(controlOf('viewport').bounds, { width: 400 });
  controlOf('viewport').fire('resize');
  showView({ scale: 1, ...placeAt(0, 0) }, false);
  expect(controlOf('minimap-frame').style.width).not.toBe(before);
});

type Middle = { across: number; down: number };
