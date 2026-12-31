import { expect, test } from 'vitest';
import { DiscoveryTopic } from '#source/client/family/family-types';
import { discoveriesTexts } from '#source/client/texts/discoveries-texts';
import { cardLabeled } from '#tests/support/discovery-cards';

const { records } = discoveriesTexts;

test('finds the longest marriage only when both deaths are known', () => {
  const deaths = { bride: { death: '10/04/1930' }, traveler: { death: '05/06/1920' } };
  expect(cardLabeled(DiscoveryTopic.LIFE, records.longestMarriage, deaths)).toMatchObject({
    documentIds: ['wedding'],
    text: 'Casaram em 1880. Bruno Lago faleceu em 1920.',
    title: 'Bruno Lago e Celia Serra, 40 anos',
    warnings: [],
  });
  expect(cardLabeled(DiscoveryTopic.LIFE, records.longestMarriage)).toBeUndefined();
  const approximate = { ...deaths, traveler: { death: '', shortDeath: '† ~1920' } };
  expect(
    cardLabeled(DiscoveryTopic.LIFE, records.longestMarriage, approximate)?.warnings,
  ).toStrictEqual([discoveriesTexts.approximateMarriage]);
});
