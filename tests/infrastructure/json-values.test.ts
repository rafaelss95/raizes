import { expect, test } from 'vitest';
import {
  cleanText,
  decodedText,
  numberOf,
  parsedJson,
  valueAt,
} from '#source/infrastructure/json-values';

const LIMIT = 4;
const SAMPLE_NUMBER = 42;

test('cleans a text of control characters, outer spaces, and what passes the limit', () => {
  expect(cleanText('  a\u0000b\tc\u001Fd  ', LIMIT)).toBe('ab\tc');
  expect(cleanText(SAMPLE_NUMBER, LIMIT)).toBe('42');
  expect(cleanText(true, LIMIT)).toBe('true');
  expect(cleanText({ field: 'value' }, LIMIT)).toBe('');
  expect(cleanText(null, LIMIT)).toBe('');
});

test('decodes an address part and gives nothing for a broken one', () => {
  expect(decodedText('a%20b')).toBe('a b');
  expect(decodedText(null)).toBe('');
  expect(decodedText('%E0%A4%A')).toBeNull();
});

test('reads a number from a number or a text, and zero from anything else', () => {
  expect(numberOf(SAMPLE_NUMBER)).toBe(SAMPLE_NUMBER);
  expect(numberOf(Number.NaN)).toBe(0);
  expect(numberOf(' 42 ')).toBe(SAMPLE_NUMBER);
  expect(numberOf('many')).toBe(0);
  expect(numberOf(null)).toBe(0);
});

test('reads JSON and gives nothing for a text that is not JSON', () => {
  expect(parsedJson('{"field":"value"}')).toStrictEqual({ field: 'value' });
  expect(parsedJson('{')).toBeNull();
  expect(parsedJson(null)).toBeNull();
});

test('reads a field only from a record', () => {
  expect(valueAt({ field: 'value' }, 'field')).toBe('value');
  expect(valueAt('text', 'field')).toBeNull();
});
