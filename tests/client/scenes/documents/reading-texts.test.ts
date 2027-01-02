import { expect, test } from 'vitest';
import type { FamilyDocument } from '#source/client/family/family-types';
import type { ReadingItem } from '#source/client/scenes/documents/reading-texts';
import { TextPart } from '#source/client/family/document-text';
import { groupedRuns } from '#source/client/scenes/documents/grouped-runs';
import { readingTexts } from '#source/client/scenes/documents/reading-texts';
import { searchedWords } from '#source/client/search/found-words';
import { glossaryFamily } from '#tests/support/glossary-family';
import { sampleDocument } from '#tests/support/scene-family';

function explainedIn(items: ReadonlyArray<ReadingItem>): ReadonlyArray<string> {
  return items.flatMap(({ runs: written }) =>
    groupedRuns(written).flatMap(({ entry, runs }) =>
      entry == null ? [] : [runs.map(({ text }) => text).join('')],
    ),
  );
}

function summaryOf(modernText: string): FamilyDocument {
  return { ...sampleDocument, modernText };
}

function foundIn(modernText: string, searchText: string): ReadonlyArray<string> {
  const texts = readingTexts(summaryOf(modernText), searchedWords(searchText));
  return texts[TextPart.SUMMARY].flatMap(({ runs }) =>
    runs.flatMap(({ isFound, text }) => (isFound ? [text] : [])),
  );
}

function wordIdsIn(items: ReadonlyArray<ReadingItem>): ReadonlyArray<string> {
  return items.flatMap(({ runs: written }) =>
    groupedRuns(written).flatMap(({ entry }) => (entry == null ? [] : [entry.id])),
  );
}

test.each([
  { found: ['Moinho'], modernText: 'Moinho novo', searchText: 'moinho' },
  { found: [], modernText: 'Pai & filho', searchText: 'amp' },
  { found: [], modernText: 'Nada', searchText: 'moinho' },
])('marks "$searchText" in $modernText', ({ found, modernText, searchText }) =>
  expect(foundIn(modernText, searchText)).toStrictEqual(found),
);

test('keeps the name of a person whole and marks the word found inside it', () => {
  const [first] = readingTexts(sampleDocument, searchedWords('gil'))[TextPart.TRANSCRIPTION];
  expect(first).toMatchObject({ gap: '', hasBreak: false });
  expect(first?.runs).toMatchObject([
    { isFound: false, personId: null, text: 'First ' },
    { isClosest: true, isFound: true, personId: 'grandfather', text: 'Gil' },
    { isFound: false, personId: null, text: ' & line' },
  ]);
});

test('explains an old word once in each text and keeps it whole when part of it is found', () => {
  const texts = readingTexts(
    {
      ...summaryOf('Na freguesia nova. Outra freguesia.'),
      todayText: { sentences: [{ places: [], text: 'A freguesia.' }] },
    },
    searchedWords('freguesia'),
  );
  expect([explainedIn(texts[TextPart.SUMMARY]), explainedIn(texts[TextPart.TODAY])]).toStrictEqual([
    ['freguesia'],
    ['freguesia'],
  ]);
});

test('breaks the line before the signature and joins the words cut at the end of a line', () => {
  const lines = readingTexts(sampleDocument, [])[TextPart.TRANSCRIPTION];
  expect(lines.map(({ gap, hasBreak }) => ({ gap, hasBreak }))).toStrictEqual([
    { gap: '', hasBreak: false },
    { gap: ' ', hasBreak: false },
    { gap: ' ', hasBreak: true },
  ]);
});

test('marks each text of a document on its own', () => {
  const book = glossaryFamily().documents.find(({ id }) => id === 'book');
  expect.assert(book != null);
  const texts = readingTexts(book, []);
  expect([...new Set(wordIdsIn(texts[TextPart.TRANSCRIPTION]))]).toStrictEqual([
    'alferes',
    'inventariante',
    'dito',
    'suplicante',
  ]);
  expect(wordIdsIn(texts[TextPart.TODAY])).toStrictEqual(['alferes', 'suplicante']);
  expect(wordIdsIn(texts[TextPart.SUMMARY])).toStrictEqual(['inventariante']);
});
