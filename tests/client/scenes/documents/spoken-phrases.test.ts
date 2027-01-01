import { expect, test } from 'vitest';
import { sentencesOf, transcribedPhrases } from '#source/client/scenes/documents/spoken-phrases';
import { sampleDocument } from '#tests/support/scene-family';

const LONG_TEXT_IN_LINES = 7;
const LONGEST_PHRASE_IN_LINES = 5;

function phrasesOf(...texts: ReadonlyArray<string>): ReturnType<typeof transcribedPhrases> {
  const lines = texts.map((text) => ({ box: [0, 0, 0, 1, 0, 1] as const, text }));
  const passages = [{ box: [0, 0, 1, 1] as const, lines, sheet: 0 }];
  return transcribedPhrases({ ...sampleDocument, passages });
}

test('cuts the summary into sentences without losing a letter', () => {
  const text = 'He was born in 1900. She was born later.';
  expect(sentencesOf(text)).toStrictEqual(['He was born in 1900. ', 'She was born later.']);
});

test('joins the words cut by the end of a line and reads the names', () => {
  expect(phrasesOf('Aos dez bap-', 'tizei a [Gil Lago|grandfather] [sic]', 'filho.')).toStrictEqual(
    [{ firstLine: 0, lineCount: 3, text: 'Aos dez baptizei a Gil Lago filho.' }],
  );
});

test('starts from a line in the middle of a phrase', () => {
  const passages = sampleDocument.passages.slice(0, 1);
  expect(transcribedPhrases({ ...sampleDocument, passages }, 1)).toStrictEqual([
    { firstLine: 1, lineCount: 1, text: 'Second line' },
  ]);
});

test('starts another phrase after a full stop and after five lines', () => {
  expect(phrasesOf('One.', 'Two').map(({ text }) => text)).toStrictEqual(['One.', 'Two']);
  const counts = phrasesOf(...'word '.repeat(LONG_TEXT_IN_LINES).trim().split(' '));
  expect(counts.map(({ firstLine }) => firstLine)).toStrictEqual([0, LONGEST_PHRASE_IN_LINES]);
});
