import { expect, test } from 'vitest';
import { toggleLegend } from '#source/client/controls/legend-popup';
import { legendState } from '#source/client/controls/legend-state';
import { controlOf, pressPageKey } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';

test('opens the legend and closes it with Escape or a press outside', () => {
  startSampleControls();
  const button = controlOf('legend-button');
  toggleLegend();
  controlOf('legend-place').fire('pointerdown');
  button.fire('pointerdown');
  expect(legendState.current().isOpen).toBe(true);
  controlOf('world').fire('pointerdown');
  expect(legendState.current().isOpen).toBe(false);
  toggleLegend();
  pressPageKey('Escape');
  expect(legendState.current().isOpen).toBe(false);
});
