import { expect, test } from 'vitest';
import { DiscoveryTopic } from '#source/client/family/family-types';
import { discoveriesTexts } from '#source/client/texts/discoveries-texts';
import { cardLabeled } from '#tests/support/discovery-cards';

const { details } = discoveriesTexts;

test('tells the profession of the dead with its explanation and source', () => {
  const text = 'Jornaleiro, pago por dia (batismo, 1880). Depois, padeiro.';
  const changes = {
    heir: { details: [{ label: 'Profissão', text: 'Piloto' }] },
    traveler: { details: [{ label: 'Profissão em 1880', text }] },
  };
  expect(cardLabeled(DiscoveryTopic.WORK, 'Jornaleiro', changes)).toMatchObject({
    text: 'Pago por dia. Fonte: batismo, 1880. Depois, padeiro.',
    title: 'Bruno Lago',
  });
  expect(cardLabeled(DiscoveryTopic.WORK, 'Ferreiro', changes)?.title).toBe('Dario Serra');
  expect(cardLabeled(DiscoveryTopic.WORK, 'Piloto', changes)).toBeUndefined();
});

test('joins the dead by their highest rank', () => {
  const label = 'Posto militar';
  const changes = {
    'bride-father': {
      details: [{ label, text: 'Capitão-mor (carta). Antes, sargento-mor da vila.' }],
    },
    founder: { details: [{ label, text: 'Alferes (lista). Coronel (Genealogia Paulistana).' }] },
    uncle: { details: [{ label, text: 'Capitão da vila (carta).' }] },
    wife: { details: [{ label, text: 'Tambor (lista).' }] },
    'wife-father': { details: [{ label, text: 'Tambor (carta).' }] },
    'wife-grandfather': { details: [{ label, text: 'Tambor (carta).' }] },
  };
  expect(cardLabeled(DiscoveryTopic.WORK, 'Coronel', changes)).toMatchObject({
    title: 'Abel Lago',
    warnings: [details.bookRank('Abel Lago')],
  });
  expect(cardLabeled(DiscoveryTopic.WORK, 'Capitão-mor', changes)?.title).toBe('Dario Serra');
  expect(cardLabeled(DiscoveryTopic.WORK, 'Capitão', changes)?.title).toBe(
    'Bruno Lago e Fausto Lago',
  );
  expect(cardLabeled(DiscoveryTopic.WORK, 'Tambor', changes)?.title).toBe('3 pessoas');
});

test('tells an office and warns when only a book knows it', () => {
  const text = 'Mestre (Genealogia Paulistana).';
  const changes = { uncle: { details: [{ label: 'Formação', text }] } };
  expect(cardLabeled(DiscoveryTopic.WORK, 'Formação', changes)).toMatchObject({
    text,
    warnings: [details.bookOffice],
  });
});

test('tells the nickname of anyone and its doubt', () => {
  const changes = {
    heir: { details: [{ label: 'Apelido', text: 'Luca. Contado por Marta.' }] },
    uncle: { details: [{ label: 'Apelido', text: 'Tio Fau, provável. Combina com o nome.' }] },
  };
  expect(cardLabeled(DiscoveryTopic.NICKNAME, 'Luca', changes)).toMatchObject({
    text: 'Contado por Marta.',
    title: 'Lucas Lago',
    warnings: [],
  });
  expect(cardLabeled(DiscoveryTopic.NICKNAME, 'Tio Fau', changes)?.warnings).toStrictEqual([
    details.probableNickname,
  ]);
});
