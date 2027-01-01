import { expect, test } from 'vitest';
import { personOf, setFamily } from '#source/client/family/family-store';
import { Evidence, Proof } from '#source/client/family/family-types';
import { openProofs } from '#source/client/guest/open-proofs';
import { familyWith } from '#tests/support/linked-family';

test('keeps what gives each parent a level, and the marriage only when it is open', () => {
  const parents = {
    parentageEvidence: Evidence.PAPERS,
    parentageProof: Proof.PROBABLE,
    strongerParent: { evidence: Evidence.MATCH, id: 'mother' },
  };
  setFamily(familyWith({ child: { ...parents, marriageProof: Proof.DOCUMENT } }));
  expect(openProofs(personOf('child'), false)).toStrictEqual(parents);
  expect(openProofs(personOf('child'), true)).toStrictEqual({
    ...parents,
    marriageProof: Proof.DOCUMENT,
  });
});
