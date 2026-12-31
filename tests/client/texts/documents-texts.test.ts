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
  expect(sourceLinkText('https://www.familysearch.org/page')).toBe('FamilySearch ↗');
  expect(sourceLinkText('https://acervo.tjba.jus.br/page')).toBe('Acervo TJBA ↗');
  expect(sourceLinkText('https://example.com/page')).toBe('Ver fonte ↗');
  expect(sourceLinkText('documents/page.webp')).toBe('Ver fonte ↗');
});

test.each([
  ['Avó', 'Avós'],
  ['Undecavô (11º)', 'Undecavôs (11ºs)'],
  ['20ª avó', '20ºs avós'],
  ['Prima do pai', 'Primas do pai'],
])('writes the plural of "%s"', (kinship, plural) => {
  expect(pluralKinshipText(kinship)).toBe(plural);
});
