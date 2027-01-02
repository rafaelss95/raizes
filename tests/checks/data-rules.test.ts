import { expect, test } from 'vitest';
import { curlyQuoteProblems } from '#source/checks/data-rules';

const CURLY_QUOTE_CODE_POINT = 8220;
const CURLY_QUOTE = String.fromCodePoint(CURLY_QUOTE_CODE_POINT);

test('reports the line of a curly quote in the family data', () => {
  const files = [{ content: Buffer.from(`plain "text"\n${CURLY_QUOTE}text`), path: 'notes.txt' }];
  expect(curlyQuoteProblems(files)).toStrictEqual([
    'notes.txt:2 uses a curly quote, write a straight one',
  ]);
});
