import { beforeEach, expect, test } from 'vitest';
import { pageAction } from '#source/client/app/page-actions';
import { controlLike, controlOf, pressPageKey } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';

beforeEach(() => {
  startSampleControls();
});

test('opens a window and returns the focus when it closes', () => {
  const windowElement = controlOf('archive-modal');
  controlOf('search-button').focus();
  pageAction('openArchive')();
  expect(windowElement.hidden).toBe(false);
  controlOf('archive-search').click();
  expect(windowElement.hidden).toBe(false);
  controlOf('archive-close').click();
  expect(windowElement.hidden).toBe(true);
  expect(FakeElement.focused).toBe(controlOf('search-button'));
});

test('closes with a click outside or Escape', () => {
  const windowElement = controlOf('archive-modal');
  pageAction('openArchive')();
  windowElement.click();
  expect(windowElement.hidden).toBe(true);
  pageAction('openArchive')();
  pressPageKey('Escape');
  expect(windowElement.hidden).toBe(true);
});

test('moves the focus into the window and gives it back to the menu', () => {
  const item = controlLike({ data: { opens: 'archive' }, inside: 'menu' });
  item.focus();
  item.fire('click');
  expect(FakeElement.focused).toBe(controlOf('archive-modal'));
  controlOf('archive-close').click();
  expect(FakeElement.focused).toBe(controlOf('menu-button'));
});
