import { expect, test } from 'vitest';
import { ancestorWords } from '#source/client/texts/generation-words';
import {
  coupleKinship,
  kinshipInSentence,
  kinshipOfViewer,
  kinshipTitle,
  plainKinship,
} from '#source/client/texts/kinship-words';

const levels = { far: 12, greatGreat: 4 };
const farGrandparents = ancestorWords(levels.far);
const greatGrandparents = ancestorWords(levels.greatGreat);

test('shows the number beside the name, and says a familiar name without it', () => {
  expect(kinshipTitle(greatGrandparents.feminine)).toBe('Trisavó (3ª)');
  expect(kinshipInSentence(greatGrandparents.feminine)).toBe('trisavó');
  expect(kinshipTitle(farGrandparents.masculine)).toBe('Undecavô (11º)');
  expect(kinshipInSentence(farGrandparents.plural)).toBe('undecavós (11ºs)');
  expect(kinshipTitle(plainKinship('parente'))).toBe('Parente');
});

test('joins two people of the same generation', () => {
  const { feminine, masculine, plural } = greatGrandparents;
  expect(coupleKinship(masculine, feminine)).toStrictEqual(plural);
  expect(coupleKinship(masculine, masculine)).toBeNull();
  expect(coupleKinship(masculine, farGrandparents.feminine)).toBeNull();
  expect(coupleKinship(plainKinship('primo'), plainKinship('prima'))).toBeNull();
});

test.each([
  ['avó', 'sua', 'sua avó'],
  ['esposa do undecavô (11º)', 'sua', 'esposa do seu undecavô (11º)'],
  ['marido da filha da tia', 'seu', 'marido da filha da sua tia'],
])('says whose %s it is', (kinship, possessive, text) =>
  expect(kinshipOfViewer(kinship, possessive)).toBe(text),
);
