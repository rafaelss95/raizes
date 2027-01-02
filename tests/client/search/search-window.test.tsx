import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { PageActions } from '#source/client/app/page-actions';
import type { Family } from '#source/client/family/family-types';
import { closeWindow, openWindows, showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { lockedDocument } from '#source/client/family/locked-document';
import { comparePeople } from '#source/client/family/people-list';
import { startSearchDocuments } from '#source/client/search/search-documents';
import { startSearch } from '#source/client/search/search-window';
import { pageShellTexts } from '#source/client/texts/page-shell-texts';
import { searchTexts } from '#source/client/texts/search-texts';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

const family: Family = {
  ...sceneFamily,
  documents: [
    { ...sampleDocument, id: 'late', modernText: 'O velho moinho', title: 'Late', year: '1950' },
    {
      ...sampleDocument,
      id: 'early',
      isClue: true,
      modernText: 'Lago e moinho',
      title: 'Early',
      year: '1850',
    },
    lockedDocument({ ...sampleDocument, id: 'closed', kind: 'Moinho' }),
  ],
};
const firstPerson = family.people.toSorted(comparePeople).at(0);
const openDocument = vi.fn<PageActions['openDocument']>();
const openPerson = vi.fn<(id: string) => void>();
const scrollIntoView = vi.fn<(place: object) => void>();
const updateFiltersBadge = vi.fn<() => void>();

function chosenIndex(): number {
  return screen
    .getAllByTestId('search-result')
    .findIndex((option) => 'highlighted' in option.dataset);
}

function field(): HTMLElement {
  return screen.getByRole('combobox', { name: pageShellTexts.searchFamily });
}

function foundTitles(): ReadonlyArray<string> {
  return screen.queryAllByTestId('found-document').map(({ textContent }) => textContent);
}

function jumps(): ReadonlyArray<string> {
  return screen.queryAllByTestId('jump').map(({ textContent }) => textContent);
}

async function pressKey(key: string): Promise<void> {
  await settled(() => {
    fireEvent.keyDown(field(), { key });
  });
}

async function search(text: string): Promise<void> {
  await settled(() => {
    fireEvent.change(field(), { target: { value: text } });
  });
}

beforeEach(async () => {
  showScreenPage();
  showAddress('/');
  vi.clearAllMocks();
  Object.assign(Element.prototype, { scrollIntoView });
  setFamily(family);
  viewState.rootId = 'child';
  registerPageActions({ openDocument, openPerson, updateFiltersBadge });
  await settled(startSearch);
  startSearchDocuments();
  await settled(() => showWindow(WindowName.SEARCH, ''));
});

afterEach(() => settled(() => closeWindow(WindowName.SEARCH)));

test('opens with the field ready and everyone listed', () => {
  expect(field()).toHaveFocus();
  expect(screen.getAllByTestId('search-result')).toHaveLength(family.people.length);
  expect(foundTitles()).toStrictEqual([]);
  expect(jumps()).toStrictEqual([]);
  expect(screen.queryByTestId('clear')).toBeNull();
});

test('lists people while typing and opens the pressed one', async () => {
  await search('eva');
  await settled(() => screen.getByTestId('search-result').click());
  expect(openPerson).toHaveBeenCalledExactlyOnceWith('aunt');
  expect(updateFiltersBadge).toHaveBeenCalledOnce();
  expect(openWindows().has(WindowName.SEARCH)).toBe(false);
});

test('lists by year the open documents that have the word', async () => {
  await search('moinho');
  const [early, late, ...others] = foundTitles();
  expect(early).toContain('Early');
  expect(late).toContain('O velho moinho');
  expect(others).toStrictEqual([]);
  expect(jumps()).toStrictEqual([]);
});

test('counts people and documents when it finds both, and goes to each', async () => {
  await search('lago');
  const peopleCount = screen.getAllByTestId('search-result').length;
  expect(jumps()).toStrictEqual([searchTexts.people(peopleCount), searchTexts.documents(1)]);
  for (const jump of screen.getAllByTestId('jump')) {
    scrollIntoView.mockClear();
    await settled(() => jump.click());
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start' });
  }
});

test('says when nothing is found, opens nothing, and starts again', async () => {
  await search('nowhere');
  expect(screen.getByTestId('empty')).toHaveTextContent(searchTexts.empty);
  await pressKey('ArrowDown');
  await pressKey('Enter');
  expect(openPerson).not.toHaveBeenCalled();
  await settled(() => screen.getByTestId('clear').click());
  expect(field()).toHaveValue('');
  expect(field()).toHaveFocus();
  expect(screen.getAllByTestId('search-result')).toHaveLength(family.people.length);
});

test('chooses with the arrows, around the ends, and opens with Enter', async () => {
  await waitFor(() => expect(chosenIndex()).toBe(0));
  await pressKey('ArrowDown');
  await waitFor(() => expect(chosenIndex()).toBe(1));
  await pressKey('ArrowUp');
  await waitFor(() => expect(chosenIndex()).toBe(0));
  await pressKey('ArrowUp');
  await waitFor(() => expect(chosenIndex()).toBe(family.people.length - 1));
  await pressKey('ArrowDown');
  await waitFor(() => expect(chosenIndex()).toBe(0));
  await pressKey('Enter');
  expect(openPerson).toHaveBeenCalledExactlyOnceWith(firstPerson?.id);
});

test('tells the screen reader which result is chosen, and none when nothing is found', async () => {
  await waitFor(() => expect(chosenIndex()).toBe(0));
  await pressKey('ArrowDown');
  await waitFor(() => expect(chosenIndex()).toBe(1));
  const results = screen.getAllByTestId('search-result');
  const selected = results.filter((result) => result.ariaSelected === 'true');
  expect(selected).toStrictEqual([results.at(1)]);
  expect(results.at(1)).toHaveAttribute('id', field().getAttribute('aria-activedescendant'));
  await search('zzzz');
  await waitFor(() => expect(field()).not.toHaveAttribute('aria-activedescendant'));
  await search('');
  await waitFor(() => expect(chosenIndex()).toBe(0));
});

test('opens the document over the search, which keeps its place', async () => {
  await search(' moinho');
  const [row] = screen.getAllByTestId('found-document');
  await settled(() => row?.click());
  expect(openDocument).toHaveBeenCalledExactlyOnceWith('early', { searchText: ' moinho' });
  expect(openWindows().has(WindowName.SEARCH)).toBe(true);
  expect(row).toHaveFocus();
});

test('starts again empty and closes with Escape', async () => {
  await search('lago');
  await pressKey('Escape');
  expect(openWindows().has(WindowName.SEARCH)).toBe(false);
  await settled(() => showWindow(WindowName.SEARCH, ''));
  expect(field()).toHaveValue('');
});

test('lists the people while the texts of the documents are on their way', async () => {
  registerPageActions({ showFoundDocuments: vi.fn<PageActions['showFoundDocuments']>() });
  await settled(() => {
    fireEvent.change(field(), { target: { value: 'moinho' } });
  });
  expect(foundTitles()).toStrictEqual([]);
  expect(screen.queryByText(searchTexts.empty)).toBeNull();
});
