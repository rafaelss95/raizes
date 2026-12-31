import { expect, test } from 'vitest';
import type { FamilyDocument } from '#source/client/family/family-types';
import { documentHit, FoundPart } from '#source/client/search/document-hit';
import { searchedWords } from '#source/client/search/found-words';
import { sampleDocument } from '#tests/support/scene-family';

const TODAY_SENTENCE_START = 0;
const lineBox = [0, 0, 0, 1, 1, 1] as const;
const familyDocument: FamilyDocument = {
  ...sampleDocument,
  modernText: 'Um resumo do moinho. Outra frase.',
  summaryLinks: [{ firstLine: 0, lastLine: 0, passage: 1, text: 'Outra frase.' }],
  todayText: {
    sentences: [
      { places: [{ firstLine: 1, lastLine: 1, passage: 0 }], text: 'A segunda linha.' },
      { places: [], text: 'O padeiro assinou.' },
    ],
  },
};

function placeOf(passageIndex: number, lineIndex: number): unknown {
  return expect.objectContaining({ lineIndex, passageIndex });
}

test.each([
  { part: FoundPart.TRANSCRIPTION, place: placeOf(0, 0), searchText: 'gil' },
  { part: FoundPart.TRANSCRIPTION, place: placeOf(1, 0), searchText: 'vigário' },
  { part: FoundPart.TODAY, place: placeOf(0, 1), searchText: 'segunda' },
  { part: FoundPart.TODAY, place: null, searchText: 'padeiro' },
  { part: FoundPart.SUMMARY, place: null, searchText: 'moinho' },
  { part: FoundPart.SUMMARY, place: placeOf(1, 0), searchText: 'outra' },
  { part: FoundPart.TITLE, place: null, searchText: 'book' },
])('finds "$searchText" in the $part', ({ part, place, searchText }) => {
  const hit = documentHit(familyDocument, searchedWords(searchText));
  expect(hit).toStrictEqual(expect.objectContaining({ part, place }));
});

test('says how far along the line the word is', () => {
  const start = documentHit(familyDocument, searchedWords('segunda linha'))?.place?.share;
  expect(start).toBeGreaterThan(TODAY_SENTENCE_START);
  expect(start).toBeLessThan(1);
});

test('reads a word that one line leaves for the next', () => {
  const broken: FamilyDocument = {
    ...sampleDocument,
    passages: [
      {
        box: [0, 0, 1, 1],
        lines: [
          { box: lineBox, text: 'O moi~' },
          { box: lineBox, text: 'nho e a pon-' },
          { box: lineBox, text: 'te' },
        ],
        sheet: 0,
      },
    ],
  };
  expect(documentHit(broken, searchedWords('moinho'))?.place?.lineIndex).toBe(0);
  expect(documentHit(broken, searchedWords('ponte'))?.place?.lineIndex).toBe(1);
});

test('finds nothing without a word or without a match', () => {
  expect(documentHit(familyDocument, searchedWords(''))).toBeNull();
  expect(documentHit(familyDocument, searchedWords('nowhere'))).toBeNull();
});
