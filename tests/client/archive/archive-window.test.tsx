import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { closeWindow, openWindows, showWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { startArchive } from '#source/client/archive/archive-window';
import { setFamily } from '#source/client/family/family-store';
import {
  archiveTexts,
  documentCountText,
  sourceCountText,
} from '#source/client/texts/archive-texts';
import { compareTexts } from '#source/client/texts/compare-texts';
import { controlsCopy } from '#source/client/texts/controls-texts';
import { documentTexts } from '#source/client/texts/documents-texts';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';
import { sampleDocument, sampleIndexRecord, sceneFamily } from '#tests/support/scene-family';

const ITEM_COUNT = 3;
const PAGE_COUNT = 4;
const SCROLLED_IN_PIXELS = 90;
const openCompare = vi.fn<() => void>();
const openDocument = vi.fn<(id: string, options: unknown) => void>();
const family: Family = {
  ...sceneFamily,
  documents: [
    { ...sampleDocument, id: 'page-1', isClue: true, title: 'Diary of <Gil>, folha 1' },
    { ...sampleDocument, id: 'page-2', isClue: true, title: 'Diary of <Gil>, folha 2' },
    { ...sampleDocument, id: 'map', location: 'Drawer', people: ['aunt'], title: 'Old map' },
  ],
  indexRecords: [sampleIndexRecord],
};

function clearButtons(): ReadonlyArray<HTMLElement> {
  return screen.queryAllByRole('button', { name: controlsCopy.clearFilters });
}

function countText(): string {
  return parts('count')
    .map(({ textContent }) => textContent)
    .join('');
}

function excerpts(): ReadonlyArray<HTMLElement> {
  return parts('excerpt');
}

async function open(value = '', shown: Family = family): Promise<void> {
  setFamily(shown);
  await settled(() => pageAction('openArchive')(value));
}

function parts(part: string): ReadonlyArray<HTMLElement> {
  return screen.queryAllByTestId(part);
}

async function search(query: string): Promise<void> {
  await settled(() => {
    fireEvent.change(searchField(), { target: { value: query } });
  });
}

function searchField(): HTMLElement {
  return screen.getByRole('searchbox', { name: archiveTexts.search });
}

function visibleCount(): number {
  return parts('card-item').length;
}

beforeEach(async () => {
  showScreenPage();
  showAddress('/');
  openCompare.mockClear();
  openDocument.mockClear();
  await settled(startArchive);
  registerPageActions({ openCompare, openDocument });
});

afterEach(() => settled(() => closeWindow(WindowName.ARCHIVE)));

test('gives every document one card, with its number of pages', async () => {
  await open();
  const dialog = screen.getByRole('dialog');
  expect(visibleCount()).toBe(ITEM_COUNT);
  expect(countText()).toBe(sourceCountText(ITEM_COUNT));
  const texts = [documentCountText(PAGE_COUNT), documentTexts.clue, archiveTexts.recordNote];
  for (const text of texts) {
    expect(dialog.textContent).toContain(text);
  }
  expect(within(dialog).getByRole('link')).toHaveAttribute('href', sampleIndexRecord.address);
  expect(dialog).not.toHaveTextContent(archiveTexts.nothingFound);
});

test('opens a document from its card and the comparison from the top', async () => {
  await open();
  await settled(() => screen.getByRole('button', { name: /Old map/u }).click());
  expect(openDocument).toHaveBeenCalledWith('map', expect.anything());
  await settled(() => screen.getByRole('button', { name: compareTexts.compare }).click());
  expect(openCompare).toHaveBeenCalledOnce();
});

test.each([
  { count: 1, value: 'clue' },
  { count: 2, value: 'sure' },
  { count: 1, value: 'indexed' },
  { count: 2, value: 'pictured' },
  { count: 1, value: 'sure,pictured' },
])('opens with the filters of the address: $value', async ({ count, value }) => {
  await open(value);
  expect(visibleCount()).toBe(count);
  await settled(() => screen.getByRole('button', { name: controlsCopy.clearFilters }).click());
  expect(visibleCount()).toBe(ITEM_COUNT);
  expect(clearButtons()).toHaveLength(0);
  expect(openWindows().get(WindowName.ARCHIVE)).toBe('');
});

test('follows the address when it changes under the open window', async () => {
  await open('clue');
  await search('diary');
  await settled(() => showWindow(WindowName.ARCHIVE, 'indexed'));
  expect(visibleCount()).toBe(1);
  expect(searchField()).toHaveValue('');
  expect(screen.getByRole('link')).toBeInTheDocument();
});

test('filters by text from the top of the list', async () => {
  await open();
  const body = screen.getByTestId('window-body');
  body.scrollTop = SCROLLED_IN_PIXELS;
  await search('nothing like this');
  expect(body.scrollTop).toBe(0);
  expect(visibleCount()).toBe(0);
  expect(parts('card-section')).toHaveLength(0);
  expect(screen.getByText(archiveTexts.nothingFound)).toBeInTheDocument();
  await search('');
  expect(visibleCount()).toBe(ITEM_COUNT);
});

test.each(['  DRAWER ', 'eva map', 'title shelf 1930', 'diary'])(
  'finds one document for %s',
  async (query) => {
    await open();
    await search(query);
    expect(visibleCount()).toBe(1);
    expect(countText()).toBe(sourceCountText(1));
  },
);

test('finds a document by its text and shows where', async () => {
  await open();
  await search('vigário');
  expect(visibleCount()).toBe(family.documents.length - 1);
  const [excerpt = document.body] = excerpts();
  expect(excerpt).toHaveTextContent('Vigario Sample');
  await settled(() => excerpt.click());
  expect(openDocument).toHaveBeenCalledWith(expect.any(String), { searchText: 'vigário' });
  await search('');
  expect(excerpts()).toHaveLength(0);
});

test('starts over each time it opens', async () => {
  await open('clue');
  await search('nothing like this');
  await settled(() => closeWindow(WindowName.ARCHIVE));
  await open();
  expect(searchField()).toHaveValue('');
  expect(visibleCount()).toBe(ITEM_COUNT);
});

test('copes with a family without documents', async () => {
  await open('', { ...sceneFamily, documents: [] });
  expect(screen.queryByRole('searchbox')).toBeNull();
  expect(screen.getByText(archiveTexts.nothingYet)).toBeInTheDocument();
});
