import { expect, test } from 'vitest';
import { controlOf, pressPageKey } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';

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
