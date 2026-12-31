import { beforeEach, expect, test, vi } from 'vitest';
import { openedWindow, watchWindows, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { family, findPerson } from '#source/client/family/family-store';
import { loadFamilyChanges } from '#source/client/tree-changes/changes-client';
import {
  refreshTree,
  setBuiltFamily,
  showSavedEntries,
} from '#source/client/tree-changes/changes-store';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { pageRoot, showControlsPage } from '#tests/client/controls/fakes/controls-page';
import { memoryStore } from '#tests/support/memory-store';
import { sampleFamily } from '#tests/support/sample-family';
import { addedPerson, birthEdit, childAddition, entryOf } from '#tests/support/tree-entries';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL, sendJson } from '#tests/support/worker-calls';

const SPREAD_TIME_IN_MILLISECONDS = 90_000;
const nothing = { entries: [], failure: null };
const render = vi.fn<() => void>();
const store = memoryStore();

beforeEach(() => {
  vi.clearAllMocks();
  showControlsPage();
  showAddress('');
  watchWindows(vi.fn<() => void>());
  registerPageActions({
    render,
    renderPanel: vi.fn<() => void>(),
    syncControls: vi.fn<() => void>(),
    updateFiltersBadge: vi.fn<() => void>(),
  });
  store.entries.clear();
  store.entries.set(`acesso:${RELATIVE_EMAIL}`, { text: '{}' });
  serveWorker(RELATIVE_EMAIL, store);
  setBuiltFamily(sampleFamily, nothing);
});

async function save(): Promise<void> {
  await sendJson(store, 'POST', '/api/tree-changes', {
    change: birthEdit,
    email: ADMINISTRATOR_EMAIL,
    id: '00000001',
    suggestionId: '',
  });
}

test('starts with the changes that came with the page, or without them', () => {
  setBuiltFamily(sampleFamily, { entries: [entryOf(1, birthEdit)], failure: null });
  expect(findPerson('grandfather')?.birth).toBe('1931, Ilha');
  setBuiltFamily(sampleFamily, { entries: null, failure: 'No network' });
  expect(family()).toBe(sampleFamily);
});

test('brings what others changed, once', async () => {
  await save();
  await expect(refreshTree()).resolves.toBe(true);
  expect(findPerson('grandfather')?.birth).toBe('1931, Ilha');
  await expect(refreshTree()).resolves.toBe(false);
  expect(render).toHaveBeenCalledOnce();
});

test('does not redraw the tree under an open window', async () => {
  await save();
  openedWindow(WindowName.BOOK);
  await expect(refreshTree()).resolves.toBe(false);
  expect(render).not.toHaveBeenCalled();
});

test('waits for its own change to reach every place before it asks again', async () => {
  showSavedEntries([entryOf(1, birthEdit)]);
  await expect(refreshTree()).resolves.toBe(false);
  expect(findPerson('grandfather')?.birth).toBe('1931, Ilha');
  vi.advanceTimersByTime(SPREAD_TIME_IN_MILLISECONDS);
  await expect(refreshTree()).resolves.toBe(true);
});

test('leaves a person who is no longer in the tree', () => {
  showSavedEntries([entryOf(1, childAddition)]);
  const { id } = addedPerson;
  Object.assign(viewState, { focusedId: id, rootId: id, selectedId: id });
  showSavedEntries([]);
  expect(viewState).toMatchObject({
    focusedId: null,
    rootId: sampleFamily.startPersonId,
    selectedId: null,
  });
});

test('asks nothing for a guest', async () => {
  const request = vi.fn<typeof fetch>();
  vi.stubGlobal('fetch', request);
  Object.assign(pageRoot().dataset, { access: 'guest' });
  await expect(loadFamilyChanges()).resolves.toMatchObject(nothing);
  setBuiltFamily({ ...sampleFamily, isGuest: true }, nothing);
  await expect(refreshTree()).resolves.toBe(false);
  expect(request).not.toHaveBeenCalled();
});
