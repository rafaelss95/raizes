import { expect, test } from 'vitest';
import type { Discovery } from '#source/client/family/family-types';
import { DiscoveryTopic } from '#source/client/family/family-types';
import { discoveriesTexts } from '#source/client/texts/discoveries-texts';
import { cardsOf } from '#tests/support/discovery-cards';
import { discoveryFamilyWith, discoveryOf } from '#tests/support/discovery-family';

const { lawsuits, prisons, slavery } = discoveriesTexts.otherDocuments;
const changes = new Map([
  ['list', { title: 'Carta sobre a prisão de Abel' }],
  ['other-list', { modernText: 'Três pessoas escravizadas' }],
  ['wedding', { title: 'Processo de Bruno' }],
]);

function documentsUnder(
  topic: DiscoveryTopic,
  title: string,
  discoveries: ReadonlyArray<Discovery> = [],
): ReadonlyArray<string> | undefined {
  const documents = discoveryFamilyWith().documents.map((document) =>
    Object.assign(structuredClone(document), changes.get(document.id)),
  );
  const cards = cardsOf(topic, {}, { discoveries, documents });
  return cards.find((card) => card.title === title)?.documentIds;
}

test.each([
  { documentId: 'wedding', title: lawsuits.title, topic: DiscoveryTopic.DISPUTE },
  { documentId: 'list', title: prisons.title, topic: DiscoveryTopic.CRIME },
  { documentId: 'other-list', title: slavery.title, topic: DiscoveryTopic.SLAVERY },
])('lists $documentId until a discovery tells it', ({ documentId, title, topic }) => {
  expect(documentsUnder(topic, title)).toStrictEqual([documentId]);
  const told = discoveryOf(topic, { documentIds: [documentId] });
  expect(documentsUnder(topic, title, [told])).toBeUndefined();
  const mistake = discoveryOf(DiscoveryTopic.MISTAKE, { documentIds: [documentId] });
  expect(documentsUnder(topic, title, [mistake])).toStrictEqual([documentId]);
});
