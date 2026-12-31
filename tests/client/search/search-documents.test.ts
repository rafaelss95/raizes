import { expect, test } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { openWindows, WindowName } from '#source/client/app/open-windows';
import { lockedDocument } from '#source/client/family/locked-document';
import { searchTexts } from '#source/client/texts/search-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf } from '#tests/client/controls/fakes/controls-page';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

const family: Family = {
  ...sceneFamily,
  documents: [
    { ...sampleDocument, id: 'late', modernText: 'O velho moinho', title: 'Late', year: '1950' },
    { ...sampleDocument, id: 'early', modernText: 'Lago e moinho', title: 'Early', year: '1850' },
    lockedDocument({ ...sampleDocument, id: 'closed', kind: 'Moinho' }),
  ],
};

function foundIds(): ReadonlyArray<string> {
  return controlOf('search-documents').children.flatMap(({ dataset }) => dataset.found ?? []);
}

function search(text: string): void {
  openWholePage({ family });
  controlOf('search-trigger').click();
  controlOf('search').value = text;
  controlOf('search').fire('input');
}

test('lists by year the open documents that have the word', () => {
  search('moinho');
  expect(foundIds()).toStrictEqual(['early', 'late']);
  expect(controlOf('search-documents').textContent).toContain('O velho moinho');
  expect(controlOf('search-jumps').hidden).toBe(true);
});

test('counts people and documents when it finds both', () => {
  search('lago');
  expect(foundIds()).toStrictEqual(['early']);
  expect(controlOf('search-jumps').hidden).toBe(false);
  expect(controlOf('search-jump-documents').textContent).toBe(searchTexts.documents(1));
  controlOf('search-jump-documents').click();
});

test('shows no document without a word', () => {
  search('');
  expect(foundIds()).toStrictEqual([]);
  expect(controlOf('search-jumps').hidden).toBe(true);
});

test('says when neither a person nor a document is found', () => {
  search('nowhere');
  expect(controlOf('search-documents').textContent).toContain(searchTexts.empty);
});

test('opens the document over the search', () => {
  search('moinho');
  controlOf('search').fire('keydown', { key: 'Enter' });
  expect(openWindows().get(WindowName.DOCUMENT)).toBe('early');
  expect(openWindows().has(WindowName.SEARCH)).toBe(true);
});
