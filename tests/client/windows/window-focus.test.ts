import { expect, test, vi } from 'vitest';
import { closeOpening, showOpening } from '#source/client/scenes/opening/opening-film';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf } from '#tests/client/controls/fakes/controls-page';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';

test('returns the focus to what was in use before the opening', () => {
  openWholePage({ isMotionReduced: true });
  controlOf('zoom-in').focus();
  showOpening(vi.fn<() => void>());
  expect(FakeElement.focused).toBe(controlOf('opening'));
  closeOpening();
  expect(FakeElement.focused).toBe(controlOf('zoom-in'));
});
