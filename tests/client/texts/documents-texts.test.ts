import { expect, test } from 'vitest';
import {
  isSignature,
  ownerText,
  severalKinship,
  sourceLinkText,
} from '#source/client/texts/documents-texts';
import { plainKinship } from '#source/client/texts/kinship-words';

test('describes a document', () => {
  expect(isSignature('O Vigario Sample')).toBe(true);
  expect(ownerText({ kinship: plainKinship('avó'), ownerName: null, possessive: 'Sua' })).toBe(
    'Sua avó',
  );
  expect(sourceLinkText('https://www.familysearch.org/page')).toBe('FamilySearch ↗');
  expect(sourceLinkText('https://acervo.tjba.jus.br/page')).toBe('Acervo TJBA ↗');
  expect(sourceLinkText('https://example.com/page')).toBe('Ver fonte ↗');
  expect(sourceLinkText('documents/page.webp')).toBe('Ver fonte ↗');
});

test('writes the plural of a kinship', () => {
  expect(severalKinship(plainKinship('tia')).word).toBe('tias');
  expect(severalKinship(plainKinship('prima do pai')).word).toBe('primas do pai');
});
