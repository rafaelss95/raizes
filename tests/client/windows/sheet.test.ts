import { beforeEach, expect, test } from 'vitest';
import { pageAction } from '#source/client/app/page-actions';
import { controlLike, controlOf, pressPageKey } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';

beforeEach(() => {
  startSampleControls();
});

test('opens a window and returns the focus when it closes', () => {
  const windowElement = controlOf('appearance-modal');
  controlOf('search-button').focus();
  pageAction('openAppearance')();
  expect(windowElement.hidden).toBe(false);
  controlOf('text-size-normal').click();
  expect(windowElement.hidden).toBe(false);
  controlOf('appearance-close').click();
  expect(windowElement.hidden).toBe(true);
  expect(FakeElement.focused).toBe(controlOf('search-button'));
});

test('closes with a click outside or Escape', () => {
  const windowElement = controlOf('appearance-modal');
  pageAction('openAppearance')();
  windowElement.click();
  expect(windowElement.hidden).toBe(true);
  pageAction('openAppearance')();
  pressPageKey('Escape');
  expect(windowElement.hidden).toBe(true);
});

test('moves the focus into the window and gives it back to the menu', () => {
  const item = controlLike({ data: { opens: 'appearance' }, inside: 'menu' });
  item.focus();
  item.fire('click');
  expect(FakeElement.focused).toBe(controlOf('appearance-modal'));
  controlOf('appearance-close').click();
  expect(FakeElement.focused).toBe(controlOf('menu-button'));
});
