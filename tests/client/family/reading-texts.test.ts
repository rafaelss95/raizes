import { expect, test } from 'vitest';
import { lockedDocument } from '#source/client/family/locked-document';
import {
  fillReadingTexts,
  keptLines,
  readingTexts,
  readingTextsFile,
  withoutReadingTexts,
} from '#source/client/family/reading-texts';
import { sampleDocument } from '#tests/support/scene-family';

const wholeDocument = {
  ...sampleDocument,
  summaryLinks: [{ firstLine: 0, lastLine: 1, passage: 0, text: 'Sample' }],
  todayText: { sentences: [], terms: [] },
};
const textsById = new Map([[wholeDocument.id, readingTexts(wholeDocument)]]);

test('takes every text of a document out of the page, and nothing else', () => {
  const written = JSON.stringify(withoutReadingTexts(wholeDocument));
  for (const text of ['First', 'Second line', 'Sample text', 'summaryLinks', 'todayText']) {
    expect(written).not.toContain(text);
  }
  expect(withoutReadingTexts(wholeDocument)).toStrictEqual({
    ...sampleDocument,
    modernText: '',
    passages: [],
  });
});

test('gives a document its texts back', () => {
  const document = withoutReadingTexts(wholeDocument);
  fillReadingTexts([document], textsById);
  expect(document).toStrictEqual(wholeDocument);
});

test('never fills a locked document', () => {
  const document = lockedDocument(wholeDocument);
  fillReadingTexts([document], textsById);
  expect(document).toStrictEqual(lockedDocument(wholeDocument));
});

test('keeps in the file only the lines of the asked documents', () => {
  const file = readingTextsFile([wholeDocument, { ...wholeDocument, id: 'other' }]);
  const lines = keptLines(file, new Set(['other']));
  expect(lines.map((line): unknown => JSON.parse(line))).toStrictEqual([
    readingTexts({ ...wholeDocument, id: 'other' }),
  ]);
});
