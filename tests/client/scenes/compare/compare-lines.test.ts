import { expect, test } from 'vitest';
import type { Box, FamilyDocument } from '#source/client/family/family-types';
import { disagreementsOf } from '#source/client/family/disagreements';
import { setFamily } from '#source/client/family/family-store';
import {
  boxAround,
  linesOf,
  markedLines,
  plainText,
} from '#source/client/scenes/compare/compare-lines';
import {
  agedPerson,
  LINE_WIDTH_IN_PIXELS,
  recordedDocument,
  recordedFamily,
} from '#tests/support/recorded-family';

const LAST_BOTTOM_IN_PIXELS = 30;

function markedTexts(lines: ReadonlyArray<string>, age = '29 anos'): ReadonlyArray<string> {
  const document = recordedDocument('one', { cited: [agedPerson({ age })], lines });
  const other = recordedDocument('other', { cited: [agedPerson({ age: '70 anos' })] });
  setFamily(recordedFamily([document, other]));
  const [reading = null] = disagreementsOf('aunt').flatMap(({ readings }) => readings);
  return markedLines(document, reading).map(({ line }) => line.text);
}

test('marks the line with the age of that person, in digits or in words', () => {
  expect(
    markedTexts(['o noivo com 35', 'annos de edade', 'a noiva com 29', 'annos']),
  ).toStrictEqual(['a noiva com 29', 'annos']);
  expect(markedTexts(['com trinta e cinco anos', 'com vinte e nove anos'])).toStrictEqual([
    'com vinte e nove anos',
  ]);
  expect(markedTexts(['com cincoenta e um anos', 'casada'], '51 anos')).toStrictEqual([
    'com cincoenta e um anos',
  ]);
});

test('marks every line of the person when no line tells the age', () =>
  expect(markedTexts(['Elisa', 'solteira'])).toStrictEqual(['Elisa', 'solteira']));

test('has no mark without a reading', () =>
  expect(markedLines(recordedDocument('one', { lines: ['Elisa'] }), null)).toStrictEqual([]));

test('joins the boxes of the lines and has none without lines', () => {
  const expected: Box = [0, 0, LINE_WIDTH_IN_PIXELS, LAST_BOTTOM_IN_PIXELS];
  const document: FamilyDocument = recordedDocument('one', { lines: ['one', 'two'] });
  expect(boxAround(linesOf(document))).toStrictEqual(expected);
  expect(boxAround([])).toBeNull();
});

test('writes a line without its marks', () => {
  const box = [0, 0, 0, 0, 0, 0] as const;
  const next = { box, text: 'da' };
  expect(plainText({ box, text: '[Elisa|aunt] foi baptiza-' }, next)).toBe('Elisa foi baptiza');
});
