import { expect, test } from 'vitest';
import { makeRoomForDrawer } from '#source/client/controls/drawer-space';
import { isDoubleTap } from '#source/client/controls/tree-gestures';
import { controlOf, fireOnWindow } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { passTime } from '#tests/client/scenes/fakes/fake-page';

const CLOSE_SCALE = 2;
const SETTLE_TIME = 1000;
const ZOOM_FACTOR = 1.6;
const point = { clientX: 300, clientY: 200, pointerType: 'touch' };

test.each([
  { distance: 10, elapsedTime: 200, isDouble: true },
  { distance: 40, elapsedTime: 200, isDouble: false },
  { distance: 10, elapsedTime: 400, isDouble: false },
])('takes two quick near taps as one gesture', ({ distance, elapsedTime, isDouble }) =>
  expect(isDoubleTap({ distance, elapsedTime })).toBe(isDouble),
);

test('zooms with a double click on the empty tree', () => {
  const { frameView, viewScale, zoomAt } = startSampleControls();
  controlOf('world').fire('dblclick', point);
  expect(zoomAt).toHaveBeenCalledExactlyOnceWith(ZOOM_FACTOR, point.clientX, point.clientY);
  controlOf('hit-card').fire('dblclick', point);
  viewScale.mockReturnValue(CLOSE_SCALE);
  controlOf('world').fire('dblclick', point);
  expect(zoomAt).toHaveBeenCalledOnce();
  expect(frameView).toHaveBeenCalledOnce();
});

test('zooms with a double tap', () => {
  const { hasMapMoved, zoomAt } = startSampleControls();
  const world = controlOf('world');
  controlOf('hit-card').fire('pointerup', point);
  world.fire('pointerup', { ...point, pointerType: 'mouse' });
  world.fire('pointerup', point);
  hasMapMoved.mockReturnValueOnce(true);
  world.fire('pointerup', point);
  world.fire('pointerup', point);
  expect(zoomAt).not.toHaveBeenCalled();
  world.fire('pointerup', point);
  expect(zoomAt).toHaveBeenCalledOnce();
});

test('frames the tree when its size changes, except while the filters move', async () => {
  const { frameView } = startSampleControls();
  await passTime(SETTLE_TIME);
  controlOf('viewport').fire('resize');
  expect(frameView).toHaveBeenCalledOnce();
  makeRoomForDrawer();
  frameView.mockClear();
  controlOf('viewport').fire('resize');
  expect(frameView).not.toHaveBeenCalled();
  fireOnWindow('orientationchange');
  await passTime(SETTLE_TIME);
  expect(frameView).toHaveBeenCalledOnce();
});

test('goes back to the base person', () => {
  const { focusRoot } = startSampleControls();
  controlOf('focus-root-button').click();
  expect(focusRoot).toHaveBeenCalledOnce();
});
