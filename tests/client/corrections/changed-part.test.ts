import { expect, test } from 'vitest';
import { changedExcerpt, changedPart } from '#source/client/corrections/changed-part';

test('finds the words that changed', () => {
  expect(changedPart('He was born in 1900 here', 'He was born in 1910 here')).toStrictEqual({
    changed: '1900 ',
    end: 'here',
    start: 'He was born in ',
  });
});

test('finds nothing in the same text', () => {
  expect(changedPart('The same', 'The same')).toStrictEqual({
    changed: '',
    end: '',
    start: 'The same',
  });
});

test('shortens a long text around the change', () => {
  const text = 'one two three four five six OLD seven eight nine ten eleven twelve';
  expect(changedExcerpt(text, text.replace('OLD', 'NEW'))).toBe(
    '…two three four five six OLD seven eight nine ten eleven…',
  );
  expect(changedExcerpt('one OLD', 'one NEW')).toBe('one OLD');
});
