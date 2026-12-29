import { expect, test } from 'vitest';
import {
  isNamedKinship,
  isSignature,
  ownerText,
  pluralKinshipText,
  sourceLinkText,
} from '#source/client/texts/documents-texts';

test('describes a document', () => {
  expect(isNamedKinship('Avô')).toBe(true);
  expect(isNamedKinship('Parente')).toBe(false);
  expect(isNamedKinship('')).toBe(false);
  expect(isSignature('O Vigario Sample')).toBe(true);
  expect(ownerText({ kinship: 'Avó', ownerName: null, possessive: 'Sua' })).toBe('Sua avó');
  expect(sourceLinkText('www.familysearch.org')).toBe('FamilySearch ↗');
  expect(sourceLinkText('acervo.tjba.jus.br')).toBe('Acervo TJBA ↗');
  expect(sourceLinkText('example.com')).toBe('Ver fonte ↗');
});

test.each([
  ['Avó', 'Avós'],
  ['Ascendente de 6ª geração', 'Ascendentes de 6ª geração'],
  ['Prima do pai', 'Primas do pai'],
])('writes the plural of "%s"', (kinship, plural) => {
  expect(pluralKinshipText(kinship)).toBe(plural);
});
