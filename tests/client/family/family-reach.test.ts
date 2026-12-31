import { expect, test } from 'vitest';
import { loosePeople } from '#source/client/family/family-reach';
import { familyOfLines, marriedTo } from '#tests/support/unlinked-family';

test('finds who has no link to the start person, and nobody who is only below or married', () => {
  const family = familyOfLines(
    { child: ['father'], half: ['father', 'stepmother'], spouse: [], stranger: ['unknown'] },
    { half: marriedTo('spouse') },
  );
  const loose = loosePeople(family);
  expect(loose.map(({ id }) => id)).toStrictEqual(['stranger', 'unknown']);
});
