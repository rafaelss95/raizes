import { expect, test } from 'vitest';
import { groupedBy } from '#source/client/family/grouped';

test('groups the items in the order in which each key appears', () => {
  const groups = groupedBy(['pear', 'fig', 'plum'], (name) => name.charAt(0));
  expect([...groups]).toStrictEqual([
    ['p', ['pear', 'plum']],
    ['f', ['fig']],
  ]);
});
