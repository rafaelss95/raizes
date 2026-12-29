import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { StorageKey, storedText, storeText } from '#source/client/app/browser-storage';
import { showControlsPage } from '#tests/client/controls/fakes/controls-page';

beforeEach(() => {
  showControlsPage();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test('keeps a text and forgets it', () => {
  expect(storeText(StorageKey.AUTHOR, 'Ana')).toBe(true);
  expect(storedText(StorageKey.AUTHOR)).toBe('Ana');
  expect(storeText(StorageKey.AUTHOR, null)).toBe(true);
  expect(storedText(StorageKey.AUTHOR)).toBeNull();
});

test('goes on without the text when the browser blocks the storage', () => {
  vi.stubGlobal('localStorage', null);
  expect(storedText(StorageKey.AUTHOR)).toBeNull();
  expect(storeText(StorageKey.AUTHOR, 'Ana')).toBe(false);
});
