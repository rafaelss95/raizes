import { expect, test } from 'vitest';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { LinkLevel } from '#source/client/family/link-level';
import { unionLevel } from '#source/client/family/union-level';
import { familyWith } from '#tests/support/linked-family';
import { spouseOf } from '#tests/support/relationships';

function showCouple(proof: Proof, marriageProof?: Proof): void {
  const told = marriageProof == null ? {} : { marriageProof };
  setFamily(
    familyWith({
      aunt: { proof: Proof.ORIGINAL, relationships: [spouseOf('companion')], ...told },
      companion: { proof, relationships: [] },
    }),
  );
}

test('takes the level of the record of the marriage', () => {
  showCouple(Proof.PROBABLE, Proof.ORIGINAL);
  expect(unionLevel('aunt', 'companion')).toBe(LinkLevel.DOCUMENT);
});

test('takes the weaker of the two people without a record of the marriage', () => {
  showCouple(Proof.BOOK);
  expect(unionLevel('aunt', 'companion')).toBe(LinkLevel.PROBABLE);
});

test('gives no level to a couple without a marriage in the file', () => {
  setFamily(familyWith({}));
  expect(unionLevel('aunt', 'companion')).toBeNull();
});

test('tells a guest no level of a couple with someone alive', () => {
  setFamily({ ...familyWith({ father: { isDeceased: false } }), isGuest: true });
  expect(unionLevel('father', 'mother')).toBeNull();
});
