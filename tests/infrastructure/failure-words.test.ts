import { expect, test } from 'vitest';
import { failureWords } from '#source/infrastructure/failure-words';

const PRIVATE_NAME = 'Rosa';

function failureWith(message: string, name = 'TypeError', stack = ''): object {
  return { message, name, stack };
}

test.each([
  ["Cannot read properties of undefined (reading 'Rosa')", 'Cannot read properties of undefined'],
  ["undefined is not an object (evaluating 'people.Rosa')", 'undefined is not an object'],
  ['tree.open is not a function', 'tree.open is not a function'],
  ["Can't find variable: leaf", "Can't find variable: leaf"],
  ['KV PUT failed: 429 Too Many Requests for Rosa', 'KV PUT failed: 429'],
  ['Unexpected token \'R\', "Rosa was b"... is not valid JSON', ''],
  ['The person Rosa is missing', ''],
])('keeps only the known words of "%s"', (message, kept) => {
  expect(failureWords(failureWith(message)).message).toBe(kept);
});

test('keeps the first places of the code, without the address of the page', () => {
  const stack = [
    `TypeError: ${PRIVATE_NAME}`,
    'at a (https://site.test/assets/first-screen-Ab_1.js:1:20)',
    `at https://site.test/?person=${PRIVATE_NAME}:4:2`,
    'b@https://site.test/assets/book-C2.js:3:40',
    'at c (https://site.test/assets/main-D3.js:5:60)',
    'at d (https://site.test/assets/main-D3.js:7:80)',
  ].join('\n');
  expect(failureWords(failureWith('', 'TypeError', stack)).places).toStrictEqual([
    'first-screen-Ab_1.js:1:20',
    'book-C2.js:3:40',
    'main-D3.js:5:60',
  ]);
});

test('gives a common name to what is not an error', () => {
  const unnamed = { message: '', name: 'Error', places: [] };
  expect(failureWords(PRIVATE_NAME)).toStrictEqual(unnamed);
  expect(failureWords(failureWith('', PRIVATE_NAME))).toStrictEqual(unnamed);
});
