import { expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { controlOf, pressPageKey } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';

const CLICK_COUNT = 2;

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
