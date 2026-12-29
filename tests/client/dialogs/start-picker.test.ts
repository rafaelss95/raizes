import { expect, test } from 'vitest';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { viewState } from '#source/client/app/view-state';
import { openStartPicker } from '#source/client/dialogs/start-picker';
import { startPickerCopy } from '#source/client/texts/dialogs-texts';
import {
  controlMatching,
  controlOf,
  controlsMatching,
  pressPageKey,
} from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';

function listedPeople(): ReadonlyArray<string> {
  return controlsMatching('[data-element="start-list"] .person-option').map(
    ({ textContent }) => textContent,
  );
}

test('asks a new visitor who they are', () => {
  const { setRootPerson, showOpening } = startSampleControls({ hostname: 'example.com' });
  openStartPicker();
  expect(controlOf('start-modal').hidden).toBe(false);
  expect(controlOf('start-text').textContent).toBe(startPickerCopy.whoAreYou);
  expect(listedPeople().some((text) => text.includes('Gil Lago'))).toBe(false);
  controlMatching('[data-element="start-list"] .person-option').fire('click');
  expect(controlOf('start-modal').hidden).toBe(true);
  expect(storedText(StorageKey.VIEWER)).toBe('child');
  expect(setRootPerson).toHaveBeenCalledExactlyOnceWith('child');
  expect(showOpening).toHaveBeenCalledOnce();
});

test('lets a known visitor see the tree from anyone', () => {
  const { setRootPerson } = startSampleControls();
  viewState.selectedId = 'aunt';
  openStartPicker();
  expect(controlOf('start-text').textContent).toBe(startPickerCopy.changePerson);
  expect(controlsMatching('[aria-current="true"]')).toHaveLength(1);
  controlOf('start-search').value = 'gil';
  controlOf('start-search').fire('input');
  expect(listedPeople()).toHaveLength(1);
  controlMatching('[data-element="start-list"] .person-option').fire('click');
  expect(setRootPerson).toHaveBeenCalledExactlyOnceWith('grandfather');
  expect(storedText(StorageKey.VIEWER)).toBe('child');
  expect(viewState.selectedId).toBeNull();
});

test('says when nobody has the name', () => {
  startSampleControls();
  openStartPicker();
  controlOf('start-search').value = 'nobody';
  controlOf('start-search').fire('input');
  expect(controlOf('start-list').textContent).toBe(startPickerCopy.nobodyFound);
});

test('closes without a choice and shows the hint', () => {
  startSampleControls();
  const dialog = controlOf('start-modal');
  openStartPicker();
  controlOf('start-search').click();
  expect(dialog.hidden).toBe(false);
  dialog.click();
  expect(dialog.hidden).toBe(true);
  expect(controlOf('hint').classList.contains('visible')).toBe(true);
  openStartPicker();
  controlOf('start-dismiss').click();
  expect(dialog.hidden).toBe(true);
  openStartPicker();
  pressPageKey('Escape');
  expect(dialog.hidden).toBe(true);
});

test('moves the focus into the dialog and gives it back', () => {
  startSampleControls();
  const opener = controlOf('filters-button');
  opener.focus();
  openStartPicker();
  expect(FakeElement.focused).toBe(controlOf('start-modal'));
  controlOf('start-dismiss').click();
  expect(FakeElement.focused).toBe(opener);
});
