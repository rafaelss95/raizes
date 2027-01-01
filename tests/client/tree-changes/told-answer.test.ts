import { expect, test } from 'vitest';
import type { FamilySuggestion } from '#source/client/suggestions/suggestions-client';
import type { WrittenFact } from '#source/client/tree-changes/written-facts';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { decadeText } from '#source/client/texts/recollection-texts';
import { toldByText } from '#source/client/texts/tree-changes-texts';
import { FactField, Relation } from '#source/client/tree-changes/change-types';
import { suggestedNotes } from '#source/client/tree-changes/edit-context';
import { toldFactField, toldParent, withToldAnswer } from '#source/client/tree-changes/told-answer';
import { SuggestionKind, SuggestionStatus } from '#source/infrastructure/wire-format';
import { recollectionFamily } from '#tests/support/recollection-family';

const DECADE = decadeText(Number('1920'));
const TODAY = new Date('2026-12-31T12:00:00');
const blank: WrittenFact = { date: '', details: '', place: '', proof: null, source: '' };
const TELLER = toldByText('Nina');

function told(recollectionId: string, message: string): FamilySuggestion {
  return {
    action: null,
    actionText: null,
    authorName: 'Nina',
    createdAt: '',
    documentId: '',
    documentPart: null,
    events: [],
    files: [],
    hasSender: true,
    hypothesisId: '',
    id: 'told',
    isOwn: false,
    kind: SuggestionKind.PERSON,
    message,
    personId: 'grandfather',
    recollectionId,
    status: SuggestionStatus.PENDING,
    subject: '',
  };
}

test('puts a decade in the date, told by the family', () => {
  const wedding = told('wedding:grandfather+grandmother', DECADE);
  expect(toldFactField(wedding)).toBe(FactField.MARRIAGE);
  expect(withToldAnswer(blank, wedding, TODAY)).toStrictEqual({
    ...blank,
    date: DECADE,
    proof: Proof.FAMILY,
    source: TELLER,
  });
  expect(suggestedNotes(wedding)).toStrictEqual([]);
});

test('keeps the words of who is not sure of the date', () => {
  const birth = told('birth:grandfather', 'Acho que foi em 1901');
  expect(withToldAnswer(blank, birth, TODAY)).toMatchObject({
    date: '',
    details: 'Acho que foi em 1901',
  });
});

test('adds the city to what a document says, and never as a document', () => {
  const known = { ...blank, date: '1900', proof: Proof.CERTIFICATE, source: 'book 7' };
  const birthplace = told('birthplace:grandfather', 'Porto/SP');
  expect(withToldAnswer(known, birthplace, TODAY)).toMatchObject({
    date: '1900',
    place: 'Porto/SP',
    proof: Proof.FAMILY,
    source: `book 7; ${TELLER}`,
  });
  const likely = { ...known, details: 'why', place: 'Vale/SP', proof: Proof.PROBABLE };
  expect(withToldAnswer(likely, birthplace, TODAY)).toMatchObject({
    details: 'why, Porto/SP',
    place: 'Vale/SP',
    proof: Proof.PROBABLE,
  });
});

test('reads a parent who is not in the tree yet', () => {
  setFamily(recollectionFamily());
  expect(toldParent(told('parents:grandfather', 'Mãe: Rosa'))).toStrictEqual({
    isDeceased: true,
    name: 'Rosa',
    relation: Relation.MOTHER,
  });
  expect(toldParent(told('parents:grandfather', 'Rosa'))).toBeNull();
  expect(toldParent(told('', 'Mãe: Rosa'))).toBeNull();
  setFamily(recollectionFamily({ grandfather: { father: 'father' } }));
  expect(toldParent(told('parents:grandfather', 'Pai: Ivo'))).toBeNull();
});
