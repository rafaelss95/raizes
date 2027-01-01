import { expect, test } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { pageAction } from '#source/client/app/page-actions';
import { sourceCountText, archiveTexts } from '#source/client/texts/archive-texts';
import { documentTexts } from '#source/client/texts/documents-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf, controlsLike } from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

const SEARCH = '?view=canopy&sources';
const SOURCE_COUNT = 5;
const PICTURED_COUNT = 2;
const family: Family = {
  ...sceneFamily,
  documents: [
    { ...sampleDocument, id: 'page-1', isClue: true, title: 'Diary of <Gil>, folha 1' },
    { ...sampleDocument, id: 'page-2', isClue: true, title: 'Diary of <Gil>, folha 2' },
    { ...sampleDocument, id: 'map', location: 'Drawer', people: ['aunt'], title: 'Old map' },
  ],
  sourceGroups: [{ items: [{ detail: '1901', text: 'Book & ink' }, { text: 'Note' }], title: 'P' }],
  sourceLinks: [
    { address: 'https://example.test/?a=1&b=2', id: 'link', site: 'Site', title: 'A <b> title' },
  ],
};

function documentIds(): ReadonlyArray<string> {
  return controlsLike({ data: { document: anyValue }, inside: 'archive-body' }).flatMap(
    ({ dataset }) => dataset.document ?? [],
  );
}

function search(query: string): void {
  controlOf('archive-search').value = query;
  controlOf('archive-search').fire('input');
}

function visibleCount(): number {
  const entries = controlsLike({ data: { source: anyValue }, inside: 'archive-body' });
  return entries.filter(({ attributes }) => !attributes.has('hidden')).length;
}

function visibleSectionCount(): number {
  const sections = controlsLike({ inside: 'archive-body', tag: 'section' });
  return sections.filter(({ attributes }) => !attributes.has('hidden')).length;
}

test('lists every document, reference and link', () => {
  openWholePage({ family, search: SEARCH });
  const { textContent } = controlOf('archive-body');
  expect(documentIds()).toStrictEqual(['page-1', 'page-2', 'map']);
  expect(visibleCount()).toBe(SOURCE_COUNT);
  expect(controlOf('archive-count').textContent).toBe(sourceCountText(SOURCE_COUNT));
  for (const text of ['Folha 1', 'Folha 2', '1901', 'Note', 'Site', documentTexts.clue]) {
    expect(textContent).toContain(text);
  }
  expect(controlsLike({ inside: 'archive-body', role: 'link' })).toHaveLength(1);
  expect(controlOf('archive-empty').hasAttribute('hidden')).toBe(true);
});

test('filters by picture and by text without drawing the list again', () => {
  openWholePage({ family, search: SEARCH });
  const [firstDocument] = controlsLike({ data: { document: anyValue }, inside: 'archive-body' });
  const filter = controlOf('archive-picture-filter');
  controlOf('archive-body').scrollTop = 90;
  filter.click();
  expect(filter.getAttribute('aria-pressed')).toBe('true');
  expect(controlOf('archive-body').scrollTop).toBe(0);
  expect(visibleCount()).toBe(PICTURED_COUNT);
  expect(visibleSectionCount()).toBe(1);
  search('note');
  expect(visibleCount()).toBe(0);
  expect(controlOf('archive-empty').hasAttribute('hidden')).toBe(false);
  filter.click();
  expect(visibleCount()).toBe(1);
  const [sameDocument] = controlsLike({ data: { document: anyValue }, inside: 'archive-body' });
  expect(sameDocument).toBe(firstDocument);
});

test.each(['  DRAWER ', 'eva map', 'site title', 'book 1901', 'diary'])(
  'finds one source for %s',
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
  expect(visibleCount()).toBe(PICTURED_COUNT);
  const excerpts = controlsLike({ data: { excerpts: anyValue }, inside: 'archive-body' });
  expect(excerpts.map(({ textContent }) => textContent).join('')).toContain('Vigario Sample');
  search('');
  expect(excerpts.map(({ textContent }) => textContent).join('')).toBe('');
});

test('starts over each time it opens', () => {
  openWholePage({ family, search: SEARCH });
  controlOf('archive-picture-filter').click();
  search('nothing like this');
  controlOf('archive-modal').click();
  pageAction('openArchive')();
  expect(controlOf('archive-search').value).toBe('');
  expect(controlOf('archive-picture-filter').getAttribute('aria-pressed')).toBe('false');
  expect(visibleCount()).toBe(SOURCE_COUNT);
});

test('copes with a family that has few sources or none', () => {
  openWholePage({ family: sceneFamily, search: SEARCH });
  expect(controlOf('archive-picture-filter').hidden).toBe(true);
  expect(visibleSectionCount()).toBe(1);
  openWholePage({ family: { ...sceneFamily, documents: [] }, search: SEARCH });
  expect(controlOf('archive-tools').hidden).toBe(true);
  expect(controlOf('archive-body').textContent).toBe(archiveTexts.nothingYet);
  expect(controlOf('archive-empty').hasAttribute('hidden')).toBe(false);
});
