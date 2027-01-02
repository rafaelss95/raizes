import { expect, test } from 'vitest';
import { controlOf, fireOnWindow } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { passTime } from '#tests/client/scenes/fakes/fake-page';

test('marks the windows that fit on the screen', async () => {
  startSampleControls();
  const box = controlOf('sample-box');
  expect(box.classList.contains('fits-screen')).toBe(true);
  box.scrollHeight = 900;
  controlOf('filters-drawer').fire('mutation');
  await passTime(0);
  expect(box.classList.contains('fits-screen')).toBe(false);
  box.scrollHeight = 601;
  controlOf('sample-message').fire('input');
  await passTime(0);
  expect(box.classList.contains('fits-screen')).toBe(true);
  box.scrollHeight = 602;
  fireOnWindow('resize');
  expect(box.classList.contains('fits-screen')).toBe(false);
});
