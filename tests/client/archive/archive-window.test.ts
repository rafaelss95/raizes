import { expect, test } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { pageAction } from '#source/client/app/page-actions';
import {
  archiveTexts,
  documentCountText,
  sourceCountText,
} from '#source/client/texts/archive-texts';
import { documentTexts } from '#source/client/texts/documents-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlLike, controlOf, controlsLike } from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { sampleDocument, sampleIndexRecord, sceneFamily } from '#tests/support/scene-family';

const ITEM_COUNT = 3;
const PAGE_COUNT = 4;
const SEARCH = '?view=canopy&sources';
const family: Family = {
  ...sceneFamily,
  documents: [
    { ...sampleDocument, id: 'page-1', isClue: true, title: 'Diary of <Gil>, folha 1' },
    { ...sampleDocument, id: 'page-2', isClue: true, title: 'Diary of <Gil>, folha 2' },
    { ...sampleDocument, id: 'map', location: 'Drawer', people: ['aunt'], title: 'Old map' },
  ],
  indexRecords: [sampleIndexRecord],
};

function documentIds(): ReadonlyArray<string> {
  return controlsLike({ data: { document: anyValue }, inside: 'archive-body' }).flatMap(
    ({ dataset }) => dataset.document ?? [],
  );
}

function excerptText(): string {
  const excerpts = controlsLike({ data: { excerpts: anyValue }, inside: 'archive-body' });
  return excerpts.map(({ textContent }) => textContent).join('');
}

function search(query: string): void {
  controlOf('archive-search').value = query;
  controlOf('archive-search').fire('input');
}

function visibleCount(): number {
  const entries = controlsLike({ data: { source: anyValue }, inside: 'archive-body' });
  return entries.length;
}

function visibleSectionCount(): number {
  const sections = controlsLike({ inside: 'archive-body', tag: 'section' });
  return sections.length;
}

test('gives every document one card, with its number of pages', () => {
  openWholePage({ family, search: SEARCH });
  const { textContent } = controlOf('archive-body');
  expect(documentIds()).toStrictEqual(['page-1', 'map']);
  expect(visibleCount()).toBe(ITEM_COUNT);
  expect(controlOf('archive-count').textContent).toBe(sourceCountText(ITEM_COUNT));
  const texts = [documentCountText(PAGE_COUNT), documentTexts.clue, archiveTexts.recordNote];
  for (const text of texts) {
    expect(textContent).toContain(text);
  }
  const record = controlLike({ data: { record: anyValue }, inside: 'archive-body' });
  expect(record.getAttribute('href')).toBe(sampleIndexRecord.address);
  expect(textContent).not.toContain(archiveTexts.nothingFound);
});

test.each([
  { count: 1, value: 'clue' },
  { count: 2, value: 'sure' },
  { count: 1, value: 'indexed' },
  { count: 2, value: 'pictured' },
  { count: 1, value: 'sure,pictured' },
])('opens with the filters of the address: $value', ({ count, value }) => {
  openWholePage({ family, search: `?view=canopy&archive=${value}` });
  expect(visibleCount()).toBe(count);
  expect(controlOf('archive-clear').hidden).toBe(false);
  controlOf('archive-clear').click();
  expect(visibleCount()).toBe(ITEM_COUNT);
  expect(controlOf('archive-clear').hidden).toBe(true);
});

test('filters by text from the top of the list', () => {
  openWholePage({ family, search: SEARCH });
  controlOf('archive-body').scrollTop = 90;
  search('nothing like this');
  expect(controlOf('archive-body').scrollTop).toBe(0);
  expect(visibleCount()).toBe(0);
  expect(visibleSectionCount()).toBe(0);
  expect(controlOf('archive-empty').textContent).toBe(archiveTexts.nothingFound);
  search('');
  expect(visibleCount()).toBe(ITEM_COUNT);
});

test.each(['  DRAWER ', 'eva map', 'title shelf 1930', 'diary'])(
  'finds one document for %s',
  (query) => {
    openWholePage({ family, search: SEARCH });
    search(query);
    expect(visibleCount()).toBe(1);
    expect(controlOf('archive-count').textContent).toBe(sourceCountText(1));
  },
);

test('finds a document by its text and shows where', () => {
  openWholePage({ family, search: SEARCH });
  search('vigário');
  expect(visibleCount()).toBe(family.documents.length - 1);
  expect(excerptText()).toContain('Vigario Sample');
  search('');
  expect(excerptText()).toBe('');
});

test('starts over each time it opens', () => {
  openWholePage({ family, search: '?view=canopy&archive=clue' });
  search('nothing like this');
  controlOf('archive-modal').click();
  pageAction('openArchive')();
  expect(controlOf('archive-search').value).toBe('');
  expect(visibleCount()).toBe(ITEM_COUNT);
});

test('copes with a family without documents', () => {
  openWholePage({ family: { ...sceneFamily, documents: [] }, search: SEARCH });
  expect(controlOf('archive-tools').hidden).toBe(true);
  expect(controlOf('archive-body').textContent).toBe(archiveTexts.nothingYet);
});
