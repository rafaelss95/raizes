import { expect, test } from 'vitest';
import { sortedJson } from '#source/family-file/sorted-json';

test('writes the keys in order, and leaves the lists as they are', () => {
  const unordered = Object.fromEntries([
    ['second', ['late', 'early']],
    ['first', null],
  ]);
  expect(sortedJson(unordered)).toBe(
    '{\n  "first": null,\n  "second": [\n    "late",\n    "early"\n  ]\n}\n',
  );
});
