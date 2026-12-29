import { expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { controlOf, pressPageKey } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';

const CLICK_COUNT = 2;
const distance = { horizontal: -2600, vertical: -1700 };
const farBounds = { bottom: 2100, height: 100, left: 3000, right: 3200, top: 2000, width: 200 };
const viewBounds = { bottom: 600, height: 500, left: 0, right: 1000, top: 100, width: 1000 };

test('turns a legend filter on and off', () => {
  const { updateHighlight } = startSampleControls();
  controlOf('legend-direct').click();
  expect(viewState.legendFilter).toBe('direct');
  expect(controlOf('legend-direct').getAttribute('aria-pressed')).toBe('true');
  expect(controlOf('legend-other').getAttribute('aria-pressed')).toBe('false');
  expect(controlOf('filters-badge').textContent).toBe('1');
  controlOf('legend-direct').click();
  expect(viewState.legendFilter).toBeNull();
  expect(controlOf('filters-badge').hidden).toBe(true);
  expect(updateHighlight).toHaveBeenCalledTimes(CLICK_COUNT);
});

test('brings a hit into view only when none is there', () => {
  const { moveView } = startSampleControls();
  controlOf('viewport').bounds = viewBounds;
  controlOf('hit-card').bounds = farBounds;
  controlOf('legend-direct').click();
  expect(moveView).toHaveBeenCalledExactlyOnceWith(distance.horizontal, distance.vertical, true);
  controlOf('hit-card').bounds = { ...viewBounds, left: 900, right: 1100 };
  controlOf('legend-other').click();
  expect(moveView).toHaveBeenCalledOnce();
});

test('moves nothing without a hit', () => {
  const { moveView } = startSampleControls();
  controlOf('hit-card').remove();
  controlOf('legend-direct').click();
  expect(moveView).not.toHaveBeenCalled();
});

test('opens the legend and closes it with Escape or a press outside', () => {
  startSampleControls();
  const button = controlOf('legend-button');
  const { classList } = controlOf('legend-popup');
  button.click();
  controlOf('legend-popup').fire('pointerdown');
  button.fire('pointerdown');
  expect(classList.contains('open')).toBe(true);
  controlOf('world').fire('pointerdown');
  expect(classList.contains('open')).toBe(false);
  button.click();
  pressPageKey('Escape');
  expect(button.getAttribute('aria-expanded')).toBe('false');
});
