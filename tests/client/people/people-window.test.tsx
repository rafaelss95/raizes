import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { closeWindow, openWindows, showWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { loadStartPerson } from '#source/client/app/start-person';
import { viewState } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { kinshipSheet } from '#source/client/people/people-sheets';
import { startPeople } from '#source/client/people/people-window';
import { setPhotos } from '#source/client/photos/person-photos';
import { cardCopy } from '#source/client/texts/card-texts';
import { controlsCopy } from '#source/client/texts/controls-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { peopleCountText, peopleTexts } from '#source/client/texts/people-texts';
import { photoTexts } from '#source/client/texts/photo-texts';
import { takePlaceOfScreen } from '#source/client/windows/mixed-places';
import { showSheet, startSheet } from '#source/client/windows/sheet';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { openList, pressOption } from '#tests/client/support/select-presses';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';
import { sceneFamily } from '#tests/support/scene-family';

const PUBLISHED_HOST = 'tree.example.test';
const changePhoto = vi.fn<(id: string, file: File) => void>();
const openKinship = vi.fn<(id: string | null) => void>();
const openPerson = vi.fn<(id: string) => void>();
const selectPerson = vi.fn<(id: string) => void>();

async function choose(field: RegExp, option: RegExp): Promise<void> {
  await openList(screen.getByRole('combobox', { name: field }));
  await settled(() => pressOption(option));
}

async function clearAll(): Promise<void> {
  await settled(() => screen.getByRole('button', { name: pageCopy.mapClear }).click());
}

function linkViewer(): void {
  loadStartPerson(PUBLISHED_HOST, 'child');
}

function listedNames(): ReadonlyArray<string | null> {
  return screen.queryAllByTestId('face-name').map(({ textContent }) => textContent);
}

async function openPeople(value = ''): Promise<void> {
  await settled(() => pageAction('openPeople')(value));
}

function searchField(): HTMLElement {
  return screen.getByRole('searchbox', { name: pageCopy.peopleSearch });
}

async function search(text: string): Promise<void> {
  await settled(() => {
    fireEvent.change(searchField(), { target: { value: text } });
  });
}

function shownValue(): string | undefined {
  return openWindows().get(WindowName.PEOPLE);
}

beforeEach(async () => {
  showScreenPage();
  showAddress('/');
  vi.clearAllMocks();
  setFamily(sceneFamily);
  loadStartPerson(PUBLISHED_HOST);
  viewState.rootId = 'child';
  await settled(startPeople);
  startSheet(kinshipSheet, vi.fn<() => void>());
  registerPageActions({ changePhoto, openKinship, openPerson, selectPerson });
});

afterEach(async () => {
  setPhotos([]);
  await settled(() => {
    closeWindow(WindowName.PEOPLE);
    closeWindow(WindowName.KINSHIP);
  });
});

test('lists everyone', async () => {
  await openPeople();
  expect(listedNames()).toHaveLength(sceneFamily.people.length);
  expect(screen.getByTestId('count')).toHaveTextContent(peopleCountText(sceneFamily.people.length));
  expect(screen.queryByRole('button', { name: pageCopy.mapClear })).toBeNull();
});

test('keeps the filters in the address and clears them all', async () => {
  await openPeople('lago');
  expect(screen.getByRole('combobox', { name: /Ramo/u })).toHaveTextContent('Lago');
  await choose(/Situação/u, /Falecid/u);
  expect(shownValue()).toMatch(/^lago,/u);
  await clearAll();
  expect(shownValue()).toBe('');
  expect(listedNames()).toHaveLength(sceneFamily.people.length);
});

test('takes a filter it does not know out of the address', async () => {
  await settled(() => showWindow(WindowName.PEOPLE, 'lago,unknown'));
  expect(shownValue()).toBe('lago');
});

test('lists whoever uses the site first, and the others by letter', async () => {
  linkViewer();
  await openPeople();
  const letters = screen.getAllByRole('heading', { level: 3 }).map((title) => title.textContent);
  expect(listedNames().at(0)).toBe(sceneFamily.people.find(({ id }) => id === 'child')?.name);
  expect(letters).toStrictEqual(letters.toSorted());
});

test('searches a name and says when no one is left', async () => {
  await openPeople();
  await search('eva do bosque');
  expect(listedNames()).toStrictEqual(['Eva do Bosque']);
  await search('nobody here');
  expect(listedNames()).toStrictEqual([]);
  expect(screen.getByTestId('empty')).toHaveTextContent(peopleTexts.empty);
  await clearAll();
  expect(searchField()).toHaveValue('');
});

test('starts the search again each time it opens', async () => {
  await openPeople();
  await search('eva');
  await settled(() => closeWindow(WindowName.PEOPLE));
  await openPeople();
  expect(searchField()).toHaveValue('');
});

test('opens the details of the person pressed', async () => {
  await openPeople();
  await search('eva do bosque');
  await settled(() => screen.getByTestId('face-row').click());
  expect(openWindows().has(WindowName.PEOPLE)).toBe(false);
  expect(openPerson).toHaveBeenCalledWith('aunt');
  expect(selectPerson).toHaveBeenCalledWith('aunt');
});

test('draws the cross of who died as an icon', async () => {
  await openPeople('deceased');
  expect(screen.getByRole('dialog').textContent).not.toContain(cardCopy.cross);
});

test('invites who is linked and has no photo, only in the whole list', async () => {
  linkViewer();
  await openPeople();
  await search('eva');
  expect(screen.queryByTestId('file')).toBeNull();
  await clearAll();
  expect(screen.getByRole('dialog')).toHaveTextContent(photoTexts.inviteTitle);
  const file = new File(['picture'], 'face.jpg', { type: 'image/jpeg' });
  await settled(() => {
    fireEvent.change(screen.getByTestId('file'), { target: { files: [] } });
    fireEvent.change(screen.getByTestId('file'), { target: { files: [file] } });
  });
  expect(changePhoto).toHaveBeenCalledExactlyOnceWith('child', file);
  expect(openWindows().has(WindowName.PEOPLE)).toBe(false);
});

test('invites no one who has a photo', async () => {
  linkViewer();
  setPhotos([{ personId: 'child', version: 'one' }]);
  await openPeople();
  expect(screen.queryByTestId('file')).toBeNull();
});

test('gives a guest the list without what is missing and without an invitation', async () => {
  setFamily({ ...sceneFamily, isGuest: true });
  await openPeople();
  expect(listedNames()).toHaveLength(sceneFamily.people.length);
  expect(screen.queryByRole('combobox', { name: new RegExp(peopleTexts.missing, 'u') })).toBeNull();
  expect(screen.queryByTestId('file')).toBeNull();
});

test('keeps only the person chosen by name, out of the address', async () => {
  await openPeople();
  await choose(/^Nome/u, /Eva do Bosque/u);
  expect(listedNames()).not.toContain('Eva do Bosque');
  expect(shownValue()).toBe('');
  expect(
    screen.getByRole('button', { name: new RegExp(`${controlsCopy.filters}.*1`, 'u') }),
  ).toBeVisible();
});

test('gives its place to the kinship and comes back with the same choices', async () => {
  await openPeople('lago');
  await search('eva');
  await settled(() => screen.getByRole('button', { name: pageCopy.kinshipOpener }).click());
  expect(openKinship).toHaveBeenCalledWith(null);
  await settled(() => {
    takePlaceOfScreen(kinshipSheet, WindowName.PEOPLE);
    showSheet(kinshipSheet);
  });
  expect([...openWindows().keys()]).toStrictEqual([WindowName.KINSHIP]);
  await settled(() => pageAction('returnToPeople')());
  expect([...openWindows()]).toStrictEqual([[WindowName.PEOPLE, 'lago']]);
  expect(searchField()).toHaveValue('eva');
});
