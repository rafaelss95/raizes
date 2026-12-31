import { expect, test } from 'vitest';
import { DiscoveryTopic, Proof } from '#source/client/family/family-types';
import { discoveriesTexts } from '#source/client/texts/discoveries-texts';
import { cardLabeled } from '#tests/support/discovery-cards';
import { spouseOf } from '#tests/support/relationships';

const { kin } = discoveriesTexts;

test('finds siblings born on the same day', () => {
  const changes = { told: { birth: '07/03/1890' }, uncle: { birth: '07/03/1890' } };
  expect(cardLabeled(DiscoveryTopic.KIN, kin.sameDay, changes)).toMatchObject({
    text: 'Nasceram em 07/03/1890, filhos de Bruno Lago e Celia Serra. Deviam ser gêmeos.',
    title: 'Fausto Lago e Gina Lago',
    warnings: [],
  });
  const probable = { ...changes, uncle: { birth: '07/03/1890', parentageProof: Proof.PROBABLE } };
  expect(cardLabeled(DiscoveryTopic.KIN, kin.sameDay, probable)?.warnings).toStrictEqual([
    kin.weakSiblings,
  ]);
  expect(cardLabeled(DiscoveryTopic.KIN, kin.sameDay)).toBeUndefined();
});

test('tells the ages of the couple with the widest gap', () => {
  const changes = {
    bride: { baptism: '10/05/1868', birth: 'Por volta de 1868', shortBirth: 'n. ~1868' },
  };
  expect(cardLabeled(DiscoveryTopic.KIN, kin.ageGap, changes)).toMatchObject({
    documentIds: ['wedding'],
    text: 'Quando casaram, em abril de 1880, Bruno Lago tinha 30 anos e Celia Serra, cerca de 11 anos.',
    title: 'Bruno Lago e Celia Serra, cerca de 18 anos',
    warnings: [discoveriesTexts.baptismAgeWarning],
  });
});

test('has no gap without the two births', () => {
  const changes = { bride: { baptism: '', birth: '', shortBirth: '' } };
  expect(cardLabeled(DiscoveryTopic.KIN, kin.ageGap, changes)).toBeUndefined();
});

test('finds a marriage of cousins by their grandparents', () => {
  const changes = {
    told: { relationships: [spouseOf('wife')] },
    'wife-father': { father: 'founder', mother: 'foundress', proof: Proof.CERTIFICATE },
  };
  expect(cardLabeled(DiscoveryTopic.KIN, kin.cousins, changes)).toMatchObject({
    text: kin.grandchildren('Abel Lago e Alba Vale'),
    title: 'Gina Lago e Hilda Bosque',
    warnings: [],
  });
  const probable = {
    ...changes,
    'wife-father': { father: 'founder', mother: 'foundress', proof: Proof.BOOK },
  };
  expect(cardLabeled(DiscoveryTopic.KIN, kin.cousins, probable)?.warnings).toStrictEqual([
    kin.weakAncestry,
  ]);
});

test('names a marriage of relatives who are not cousins', () => {
  const changes = {
    told: { relationships: [spouseOf('wife-father')] },
    'wife-father': { father: 'founder', mother: 'foundress' },
  };
  expect(cardLabeled(DiscoveryTopic.KIN, kin.relatives, changes)?.text).toBe(
    kin.descendants('Abel Lago e Alba Vale'),
  );
});
