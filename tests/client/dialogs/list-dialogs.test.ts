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
  const dialog = controlOf('archive-modal');
  controlOf('archive-button').click();
  expect(dialog.hidden).toBe(false);
  controlOf('archive-search').click();
  expect(dialog.hidden).toBe(false);
  controlOf('archive-close').click();
  expect(dialog.hidden).toBe(true);
  expect(FakeElement.focused).toBe(controlOf('archive-button'));
});

test('closes with a click outside or Escape', () => {
  const dialog = controlOf('archive-modal');
  controlOf('archive-button').click();
  dialog.click();
  expect(dialog.hidden).toBe(true);
  controlOf('archive-button').click();
  showWindows(
    new Map([
      [WindowName.ARCHIVE, ''],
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
  const item = controlMatching('[data-element="menu"] [data-opens="archive-button"]');
  item.focus();
  item.fire('click');
  expect(FakeElement.focused).toBe(controlOf('archive-modal'));
  controlOf('archive-close').click();
  expect(FakeElement.focused).toBe(controlOf('menu-button'));
});
