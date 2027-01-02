import { expect, test } from 'vitest';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { chooseMenuItem } from '#source/client/controls/menu-items';
import { messageState } from '#source/client/controls/message-state';
import { startPickerCopy, viewerText } from '#source/client/texts/windows-texts';
import {
  controlLike,
  controlOf,
  controlsLike,
  pressPageKey,
} from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';

function listedPeople(): ReadonlyArray<string> {
  return controlsLike({ inside: 'start-list', role: 'button' }).map(
    ({ textContent }) => textContent,
  );
}

test('asks a new visitor who they are', () => {
  const { setRootPerson, showOpening } = startSampleControls({ hostname: 'example.com' });
  pageAction('openStartPicker')();
  expect(controlOf('start-modal').hidden).toBe(false);
  expect(controlOf('start-text').textContent).toBe(startPickerCopy.whoAreYou);
  expect(listedPeople().some((text) => text.includes('Gil Lago'))).toBe(false);
  controlLike({ inside: 'start-list', role: 'button' }).fire('click');
  expect(controlOf('start-modal').hidden).toBe(true);
  expect(storedText(StorageKey.VIEWER)).toBe('child');
  expect(setRootPerson).toHaveBeenCalledExactlyOnceWith('child');
  expect(showOpening).toHaveBeenCalledOnce();
});

test('lets a known visitor see the tree from anyone', () => {
  const { setRootPerson } = startSampleControls();
  viewState.selectedId = 'aunt';
  pageAction('openStartPicker')();
  expect(controlOf('start-text').textContent).toBe(startPickerCopy.changePerson);
  expect(controlsLike({ attributes: { 'aria-current': 'true' } })).toHaveLength(1);
  controlOf('start-search').value = 'gil';
  controlOf('start-search').fire('input');
  expect(listedPeople()).toHaveLength(1);
  controlLike({ inside: 'start-list', role: 'button' }).fire('click');
  expect(setRootPerson).toHaveBeenCalledExactlyOnceWith('grandfather');
  expect(storedText(StorageKey.VIEWER)).toBe('child');
  expect(viewState.selectedId).toBeNull();
});

test('lets the visitor correct who they are', () => {
  startSampleControls({ stored: { [StorageKey.AUTHOR]: 'Iris Campo' } });
  pageAction('openStartPicker')();
  expect(controlOf('start-viewer-text').textContent).toBe(viewerText('Ana Clara do Bosque Lago'));
  controlOf('start-correction').click();
  expect(controlOf('start-text').textContent).toBe(startPickerCopy.whoAreYou);
  expect(controlOf('start-viewer').hidden).toBe(true);
  expect(listedPeople().some((text) => text.includes('Gil Lago'))).toBe(false);
  controlOf('start-search').value = 'eva';
  controlOf('start-search').fire('input');
  controlLike({ inside: 'start-list', role: 'button' }).fire('click');
  expect(storedText(StorageKey.VIEWER)).toBe('aunt');
  expect(storedText(StorageKey.AUTHOR)).toBeNull();
});

test('leaves the correction of a linked person to who manages the access', () => {
  startSampleControls({ linkedPersonId: 'aunt' });
  pageAction('openStartPicker')();
  expect(controlOf('start-viewer-text').textContent).toBe(viewerText('Eva do Bosque'));
  expect(controlOf('start-correction').hidden).toBe(true);
});

test('says when nobody has the name', () => {
  startSampleControls();
  pageAction('openStartPicker')();
  controlOf('start-search').value = 'nobody';
  controlOf('start-search').fire('input');
  expect(controlOf('start-list').textContent).toBe(startPickerCopy.nobodyFound);
});

test('closes without a choice and shows the hint', () => {
  startSampleControls();
  const windowElement = controlOf('start-modal');
  pageAction('openStartPicker')();
  controlOf('start-search').click();
  expect(windowElement.hidden).toBe(false);
  windowElement.click();
  expect(windowElement.hidden).toBe(true);
  expect(messageState.current().isHintShown).toBe(true);
  pageAction('openStartPicker')();
  controlOf('start-dismiss').click();
  expect(windowElement.hidden).toBe(true);
  pageAction('openStartPicker')();
  pressPageKey('Escape');
  expect(windowElement.hidden).toBe(true);
});

test('moves the focus into the windowElement and gives it back', () => {
  startSampleControls();
  const opener = controlOf('filters-button');
  opener.focus();
  pageAction('openStartPicker')();
  expect(FakeElement.focused).toBe(controlOf('start-modal'));
  controlOf('start-dismiss').click();
  expect(FakeElement.focused).toBe(opener);
});

test('opens a window and returns the focus when it closes', () => {
  startSampleControls();
  const windowElement = controlOf('start-modal');
  controlOf('search-button').focus();
  pageAction('openStartPicker')();
  expect(windowElement.hidden).toBe(false);
  controlOf('start-search').click();
  expect(windowElement.hidden).toBe(false);
  controlOf('start-close').click();
  expect(windowElement.hidden).toBe(true);
  expect(FakeElement.focused).toBe(controlOf('search-button'));
});

test('closes with a click outside or Escape', () => {
  startSampleControls();
  const windowElement = controlOf('start-modal');
  pageAction('openStartPicker')();
  windowElement.click();
  expect(windowElement.hidden).toBe(true);
  pageAction('openStartPicker')();
  pressPageKey('Escape');
  expect(windowElement.hidden).toBe(true);
});

test('moves the focus into the window and gives it back to the menu', () => {
  startSampleControls();
  chooseMenuItem('start');
  expect(FakeElement.focused).toBe(controlOf('start-modal'));
  controlOf('start-close').click();
  expect(FakeElement.focused).toBe(controlOf('menu-button'));
});
