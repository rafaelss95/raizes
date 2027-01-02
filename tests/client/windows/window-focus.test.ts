import { expect, test } from 'vitest';
import { elementOf } from '#source/client/page/dom';
import { focusWindow, returnFocus } from '#source/client/windows/window-focus';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf } from '#tests/client/controls/fakes/controls-page';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';

test('returns the focus to what was in use before the window', () => {
  openWholePage({ isMotionReduced: true });
  const correction = elementOf('correction-modal', HTMLElement);
  controlOf('zoom-in').focus();
  focusWindow(correction);
  expect(FakeElement.focused).toBe(controlOf('correction-modal'));
  returnFocus(correction);
  expect(FakeElement.focused).toBe(controlOf('zoom-in'));
});
