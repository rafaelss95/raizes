import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import type { PageActions } from '#source/client/app/page-actions';
import { StorageKey, storedText, storeText } from '#source/client/app/browser-storage';
import { openWindows, watchWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { loadStartPerson } from '#source/client/app/start-person';
import { viewState } from '#source/client/app/view-state';
import { messageState, newMessages } from '#source/client/controls/message-state';
import { noop } from '#source/client/design-system/noop';
import { setFamily } from '#source/client/family/family-store';
import { pageCopy } from '#source/client/texts/page-texts';
import { startPickerCopy, viewerText } from '#source/client/texts/windows-texts';
import { startStartPicker } from '#source/client/windows/start-picker';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { closeWays } from '#tests/client/windows/close-ways';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';
import { buttonNamed, buttonsNamed } from '#tests/client/windows/served-screen';
import { sampleFamily } from '#tests/support/sample-family';

const PUBLISHED_HOST = 'tree.example.test';
const VISITOR_HOST = 'localhost';
const actions = {
  renderPanel: vi.fn<PageActions['renderPanel']>(),
  setRootPerson: vi.fn<PageActions['setRootPerson']>(),
  showOpening: vi.fn<PageActions['showOpening']>((onClose) => onClose()),
  updateFiltersBadge: vi.fn<PageActions['updateFiltersBadge']>(),
};

beforeEach(async () => {
  localStorage.clear();
  showScreenPage();
  showAddress('/');
  setFamily(sampleFamily);
  vi.clearAllMocks();
  messageState.change(newMessages());
  registerPageActions(actions);
  watchWindows(noop);
  await settled(startStartPicker);
});

function isOpen(): boolean {
  return openWindows().has(WindowName.VIEW_AS);
}

function listedPeople(): ReadonlyArray<HTMLElement> {
  return screen.queryAllByTestId('pick-list-option');
}

async function openPicker(hostname: string, linkedPersonId: string | null = null): Promise<void> {
  loadStartPerson(hostname, linkedPersonId);
  await settled(() => pageAction('openStartPicker')());
}

async function pickFirst(): Promise<void> {
  const [first] = listedPeople();
  await settled(() => first?.click());
}

async function search(text: string): Promise<void> {
  await settled(() => {
    fireEvent.change(screen.getByRole('searchbox', { name: pageCopy.searchPerson }), {
      target: { value: text },
    });
  });
}

test('asks a new visitor who they are', async () => {
  await openPicker(PUBLISHED_HOST);
  expect(screen.getByText(startPickerCopy.whoAreYou)).toBeVisible();
  expect(buttonsNamed(/Gil Lago/u)).toHaveLength(0);
  await pickFirst();
  expect(isOpen()).toBe(false);
  expect(storedText(StorageKey.VIEWER)).toBe('child');
  expect(actions.setRootPerson).toHaveBeenCalledExactlyOnceWith('child');
  expect(actions.showOpening).toHaveBeenCalledOnce();
});

test('lets a known visitor see the tree from anyone', async () => {
  viewState.selectedId = 'aunt';
  await openPicker(VISITOR_HOST);
  expect(screen.getByText(startPickerCopy.changePerson)).toBeVisible();
  expect(listedPeople().filter((row) => row.ariaCurrent === 'true')).toHaveLength(1);
  await search('gil');
  expect(listedPeople()).toHaveLength(1);
  await pickFirst();
  expect(actions.setRootPerson).toHaveBeenCalledExactlyOnceWith('grandfather');
  expect(viewState.selectedId).toBeNull();
});

test('lets the visitor correct who they are', async () => {
  storeText(StorageKey.AUTHOR, 'Iris Campo');
  await openPicker(VISITOR_HOST);
  const known = viewerText('Ana Clara do Bosque Lago');
  expect(screen.getByText(known)).toBeVisible();
  buttonNamed(pageCopy.wrongViewer).focus();
  await settled(() => buttonNamed(pageCopy.wrongViewer).click());
  await waitFor(() => expect(screen.getByRole('dialog')).toHaveFocus());
  expect(screen.getByText(startPickerCopy.whoAreYou)).toBeVisible();
  expect(screen.queryByText(known)).not.toBeInTheDocument();
  expect(buttonsNamed(/Gil Lago/u)).toHaveLength(0);
  await search('eva');
  await pickFirst();
  expect(storedText(StorageKey.VIEWER)).toBe('aunt');
  expect(storedText(StorageKey.AUTHOR)).toBeNull();
});

test('leaves the correction of a linked person to who manages the access', async () => {
  await openPicker(VISITOR_HOST, 'aunt');
  expect(screen.getByText(viewerText('Eva do Bosque'))).toBeVisible();
  expect(buttonsNamed(pageCopy.wrongViewer)).toHaveLength(0);
});

test('says when nobody has the name', async () => {
  await openPicker(VISITOR_HOST);
  await search('nobody');
  expect(within(screen.getByRole('dialog')).getByText(startPickerCopy.nobodyFound)).toBeVisible();
});

test.each(closeWays)('shows the hint after closing with $way', async ({ close }) => {
  await openPicker(VISITOR_HOST);
  await settled(() => close());
  expect(isOpen()).toBe(false);
  expect(messageState.current().isHintShown).toBe(true);
});
