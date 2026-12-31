import { expect, test } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { sourceCountText, archiveTexts } from '#source/client/texts/archive-texts';
import { documentTexts } from '#source/client/texts/documents-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf, controlsMatching } from '#tests/client/controls/fakes/controls-page';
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
  return controlsMatching('[data-element="archive-body"] [data-document]').flatMap(
    ({ dataset }) => dataset.document ?? [],
  );
}

function search(query: string): void {
  controlOf('archive-search').value = query;
  controlOf('archive-search').fire('input');
}

function visibleCount(): number {
  const entries = controlsMatching('[data-element="archive-body"] [data-source]');
  return entries.filter(({ attributes }) => !attributes.has('hidden')).length;
}

function visibleSectionCount(): number {
  const sections = controlsMatching('[data-element="archive-body"] section');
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
  expect(controlsMatching('[data-element="archive-body"] a')).toHaveLength(1);
  expect(controlOf('archive-empty').hasAttribute('hidden')).toBe(true);
});

test('filters by picture and by text without drawing the list again', () => {
  openWholePage({ family, search: SEARCH });
  const [firstDocument] = controlsMatching('[data-element="archive-body"] [data-document]');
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
  const [sameDocument] = controlsMatching('[data-element="archive-body"] [data-document]');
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
  const excerpts = controlsMatching('[data-element="archive-body"] [data-excerpts]');
  expect(excerpts.map(({ textContent }) => textContent).join('')).toContain('Vigario Sample');
  search('');
  expect(excerpts.map(({ textContent }) => textContent).join('')).toBe('');
});

test('starts over each time it opens', () => {
  openWholePage({ family, search: SEARCH });
  controlOf('archive-picture-filter').click();
  search('nothing like this');
  controlOf('archive-modal').click();
  controlOf('archive-button').click();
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
