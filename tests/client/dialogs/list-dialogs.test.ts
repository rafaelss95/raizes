import { beforeEach, expect, test } from 'vitest';
import { showWindows, WindowName } from '#source/client/app/open-windows';
import {
  controlMatching,
  controlOf,
  pressPageKey,
} from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';

beforeEach(() => {
  startSampleControls();
});

test('opens a list and returns the focus when it closes', () => {
  const dialog = controlOf('sources-modal');
  controlOf('sources-button').click();
  expect(dialog.hidden).toBe(false);
  controlOf('sources-search').click();
  expect(dialog.hidden).toBe(false);
  controlOf('sources-close').click();
  expect(dialog.hidden).toBe(true);
  expect(FakeElement.focused).toBe(controlOf('sources-button'));
});

test('closes with a click outside or Escape', () => {
  const dialog = controlOf('sources-modal');
  controlOf('sources-button').click();
  dialog.click();
  expect(dialog.hidden).toBe(true);
  controlOf('sources-button').click();
  showWindows(
    new Map([
      [WindowName.SOURCES, ''],
      [WindowName.HYPOTHESIS, 'outside'],
    ]),
  );
  controlOf('hypothesis-message').value = 'A story';
  pressPageKey('Escape');
  expect(dialog.hidden).toBe(false);
  controlOf('confirm-discard').click();
  pressPageKey('Escape');
  expect(dialog.hidden).toBe(true);
});

test('moves the focus into the list and gives it back to the menu', () => {
  const item = controlMatching('[data-element="menu"] [data-opens="sources-button"]');
  item.focus();
  item.fire('click');
  expect(FakeElement.focused).toBe(controlOf('sources-modal'));
  controlOf('sources-close').click();
  expect(FakeElement.focused).toBe(controlOf('menu-button'));
});
