import { expect, test } from 'vitest';
import { DocumentRole } from '#source/client/family/document-record';
import { DiscoveryTopic } from '#source/client/family/family-types';
import { computedFamily } from '#source/family-file/computed-family';
import { discoveryOf } from '#tests/support/discovery-family';
import { citedPerson } from '#tests/support/recorded-document';
import { householdHead, householdList, householdOf } from '#tests/support/recorded-household';

test('puts what the documents tell before what is written by hand', () => {
  const enslaved = citedPerson('2', { name: 'Rosa', of: '1', role: DocumentRole.ENSLAVED });
  const { stored } = householdOf([householdList('1820', [householdHead(), enslaved])], {
    discoveries: [discoveryOf(DiscoveryTopic.NICKNAME)],
  });
  expect(computedFamily(stored).discoveries?.map(({ topic }) => topic)).toStrictEqual([
    DiscoveryTopic.LIFE,
    DiscoveryTopic.SLAVERY,
    DiscoveryTopic.NICKNAME,
  ]);
});
