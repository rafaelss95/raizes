import { expect, test } from 'vitest';
import { setFamily } from '#source/client/family/family-store';
import { scopeOf } from '#source/client/family/person-scope';
import { sampleFamily } from '#tests/support/sample-family';

test('gives a person their branches, or the ones of who they are with', () => {
  setFamily(sampleFamily);
  expect(scopeOf('father')).toStrictEqual(['lago']);
  expect([...scopeOf('child')].toSorted()).toStrictEqual(['bosque', 'lago']);
  expect(scopeOf('stepmother')).toStrictEqual(['lago']);
  expect(scopeOf('nobody')).toStrictEqual([]);
});
