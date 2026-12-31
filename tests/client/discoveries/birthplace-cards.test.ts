import { expect, test } from 'vitest';
import { DiscoveryTopic, LifeFact, Proof, Sex } from '#source/client/family/family-types';
import { discoveriesTexts } from '#source/client/texts/discoveries-texts';
import { cardLabeled, cardsOf } from '#tests/support/discovery-cards';

const NORTH_PORT = 'Porto, Norte, Brasil';

test('joins the dead who were born in the same place abroad', () => {
  expect(cardLabeled(DiscoveryTopic.ABROAD, 'Vila, Beira, Longe')).toMatchObject({
    text: 'Abel Lago e Alba Vale eram os pais de Bruno Lago. Bruno Lago era o pai de Fausto Lago.',
    title: 'Abel Lago, Alba Vale e Bruno Lago',
  });
});

test('reads the country from the birth when there is no place', () => {
  const born = 'Natural da ilha do Pico, Açores, Portugal (livro)';
  const changes = {
    'bride-father': { birth: born, proof: Proof.BOOK },
    uncle: { birth: 'Natural do Estado da Bahia (batismo)' },
    'wife-father': { birth: born, sex: Sex.MALE },
  };
  const cards = cardsOf(DiscoveryTopic.ABROAD, changes);
  expect(cards.map(({ label }) => label)).not.toContain('Estado da Bahia');
  expect(cards.find(({ label }) => label === 'Ilha do Pico, Açores, Portugal')).toMatchObject({
    text: 'Igor Bosque era o pai de Hilda Bosque.',
    warnings: [discoveriesTexts.probableBirthplace('Dario Serra e Igor Bosque')],
  });
});

test('says nothing about who was born in Brazil', () => {
  const places = [{ fact: LifeFact.BIRTH, label: 'Naturalidade', place: NORTH_PORT }];
  const changes = { founder: { places }, foundress: { places }, traveler: { places } };
  expect(cardsOf(DiscoveryTopic.ABROAD, changes)).toStrictEqual([]);
});
