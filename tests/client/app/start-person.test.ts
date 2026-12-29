import { beforeEach, expect, test } from 'vitest';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import {
  currentStartPersonId,
  hasChosenStart,
  loadStartPerson,
  storeStartPerson,
} from '#source/client/app/start-person';
import { viewState } from '#source/client/app/view-state';
import { currentViewerId } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { showControlsPage } from '#tests/client/controls/fakes/controls-page';
import { sampleFamily } from '#tests/support/sample-family';

const PUBLISHED_HOST = 'tree.example.test';

beforeEach(() => {
  setFamily(sampleFamily);
});

test('knows nothing about a new visitor', () => {
  showControlsPage();
  loadStartPerson(PUBLISHED_HOST);
  expect(hasChosenStart()).toBe(false);
  expect(currentStartPersonId()).toBe('child');
  expect(currentViewerId()).toBeNull();
});

test('takes the start person of the last visit as the viewer', () => {
  showControlsPage({ stored: { [StorageKey.START_PERSON]: 'mother' } });
  loadStartPerson(PUBLISHED_HOST);
  expect(hasChosenStart()).toBe(true);
  expect(currentStartPersonId()).toBe('mother');
  expect(currentViewerId()).toBe('mother');
});

test('falls back to the family when the stored person left it', () => {
  showControlsPage({ stored: { [StorageKey.START_PERSON]: 'stranger' } });
  loadStartPerson(PUBLISHED_HOST);
  expect(currentStartPersonId()).toBe('child');
  expect(currentViewerId()).toBeNull();
});

test.each(['localhost', 'preview.localhost', '127.0.0.1', '[::1]'])(
  'skips the question about who visits on %s',
  (hostname) => {
    showControlsPage();
    loadStartPerson(hostname);
    expect(hasChosenStart()).toBe(true);
    expect(currentViewerId()).toBe('child');
  },
);

test('keeps the chosen start person', () => {
  showControlsPage();
  loadStartPerson(PUBLISHED_HOST);
  storeStartPerson('father');
  expect(viewState.rootId).toBe('father');
  expect(hasChosenStart()).toBe(true);
  expect(storedText(StorageKey.START_PERSON)).toBe('father');
});
