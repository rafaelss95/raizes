import { expect, test } from 'vitest';
import { Proof } from '#source/client/family/family-types';
import { FactField } from '#source/client/tree-changes/change-types';
import { emptyFact } from '#source/client/tree-changes/person-facts';
import { factFrom, isSameWritten, readFact } from '#source/client/tree-changes/written-facts';

const context = {
  before: null,
  defaultSource: 'told by Eva',
  today: new Date('2026-03-04T12:00:00'),
};
const nothing = readFact(emptyFact);

test('writes a fact with its place, details, and source', () => {
  const written = {
    date: '5/3/1950',
    details: 'at home',
    place: 'Porto/SP',
    proof: Proof.CERTIFICATE,
    source: 'page 5',
  };
  const fact = {
    card: 'n. 05/03/1950',
    place: 'Porto, SP, Brasil',
    proof: Proof.CERTIFICATE,
    text: '05/03/1950, Porto/SP, at home (page 5)',
  };
  expect(factFrom(FactField.BIRTH, written, context)).toStrictEqual(fact);
  expect(readFact(fact)).toStrictEqual({ ...written, date: '05/03/1950' });
});

test.each([
  ['1950, home (the old one) (page 5)', 'home (the old one)', 'page 5'],
  ['1950, home (book (page 5))', 'home', 'book (page 5)'],
  ['1950, home (page 5) of Eva', 'home (page 5) of Eva', ''],
  ['1950, home (page 5))', 'home', 'page 5)'],
])('reads the source from the last parentheses of %s', (text, details, source) => {
  expect(readFact({ ...emptyFact, text })).toMatchObject({ date: '1950', details, source });
});

test('says who told a fact of the family', () => {
  const told = { ...nothing, date: '1950' };
  expect(factFrom(FactField.DEATH, told, context)).toMatchObject({
    card: '1950',
    text: '1950 (told by Eva)',
  });
});

test('writes only the place of a birth without a date', () => {
  const fact = factFrom(FactField.BIRTH, { ...nothing, place: 'Porto/SP' }, context);
  expect(fact?.text).toBe('Natural de Porto/SP (told by Eva)');
  expect(fact?.card).toBe('');
});

test('keeps a date that is written in a way the form does not know', () => {
  const before = { card: '~1950', place: '', proof: null, text: 'Depois de 1949, on the road' };
  const written = { ...readFact(before), details: 'on the way' };
  expect(factFrom(FactField.DEATH, written, { ...context, before })).toMatchObject({
    card: '~1950',
    text: 'Depois de 1949, on the way',
  });
});

test('clears a fact, and refuses a wrong date', () => {
  expect(factFrom(FactField.BAPTISM, nothing, context)).toStrictEqual(emptyFact);
  expect(factFrom(FactField.MARRIAGE, { ...nothing, date: 'soon' }, context)).toBeNull();
});

test('reads the date of the card when there is no text', () => {
  expect(readFact({ ...emptyFact, card: 'n. ~1950' }).date).toBe('Por volta de 1950');
  expect(readFact({ ...emptyFact, card: 'n. 1950' }).date).toBe('1950');
});

test('compares every part of a fact', () => {
  expect(isSameWritten(nothing, { ...nothing })).toBe(true);
  expect(isSameWritten(nothing, { ...nothing, source: 'book' })).toBe(false);
});
