import { expect, test } from 'vitest';
import { elementOf } from '#source/client/page/dom';
import { focusWindow, returnFocus } from '#source/client/windows/window-focus';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf } from '#tests/client/controls/fakes/controls-page';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';

test('returns the focus to what was in use before the window', () => {
  openWholePage({ isMotionReduced: true });
  const windowElement = elementOf('start-modal', HTMLElement);
  controlOf('zoom-in').focus();
  focusWindow(windowElement);
  expect(FakeElement.focused).toBe(controlOf('start-modal'));
  returnFocus(windowElement);
  expect(FakeElement.focused).toBe(controlOf('zoom-in'));
});
