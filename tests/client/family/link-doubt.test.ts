import { expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import type { Doubt } from '#source/client/texts/confidence-texts';
import { personOf, setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { linkDoubt } from '#source/client/family/link-doubt';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { familyWith } from '#tests/support/linked-family';

function doubtWith(child: Partial<Person>): Doubt | null {
  setFamily(familyWith({ child }));
  return linkDoubt(personOf('child'));
}

test('has no doubt in what a document or the family confirms', () => {
  expect(doubtWith({ parentageProof: Proof.CERTIFICATE })).toBeNull();
  expect(doubtWith({ parentageProof: Proof.FAMILY })).toBeNull();
});

test('reads the reason and what is missing from the note about the parents', () => {
  const doubt = { missing: 'o batismo.', reason: 'O papel não diz o parentesco.' };
  const notes = [confidenceTexts.doubtNote(doubt)];
  expect(notes).toStrictEqual([
    'Os pais são prováveis. O papel não diz o parentesco. Falta: o batismo.',
  ]);
  expect(doubtWith({ notes, parentageProof: Proof.PROBABLE })).toStrictEqual(doubt);
});

test.each([
  [Proof.BOOK, confidenceTexts.bookDoubt],
  [Proof.INDEXED, confidenceTexts.indexedDoubt],
  [Proof.PROBABLE, confidenceTexts.unexplainedDoubt],
])('tells the usual reason of the proof %s without a note', (parentageProof, doubt) => {
  expect(doubtWith({ notes: [], parentageProof })).toStrictEqual(doubt);
});
