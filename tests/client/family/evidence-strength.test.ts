import { expect, test } from 'vitest';
import {
  EvidenceStrength,
  parentageStrength,
  strengthOf,
} from '#source/client/family/evidence-strength';
import { personOf, setFamily } from '#source/client/family/family-store';
import { Evidence, Proof } from '#source/client/family/family-types';
import { familyWith } from '#tests/support/linked-family';

test.each([
  [Evidence.BOOK, EvidenceStrength.WEAK],
  [Evidence.COPY, EvidenceStrength.STRONG],
  [Evidence.NAME, EvidenceStrength.WEAK],
  [Evidence.PAPERS, EvidenceStrength.MEDIUM],
])('weighs the evidence "%s" as "%s"', (evidence, strength) => {
  expect(strengthOf(evidence)).toBe(strength);
});

test.each([
  [{ parentageEvidence: Evidence.PAPERS, parentageProof: Proof.PROBABLE }, EvidenceStrength.MEDIUM],
  [{ parentageProof: Proof.BOOK }, EvidenceStrength.WEAK],
  [{ parentageProof: Proof.INDEXED }, EvidenceStrength.STRONG],
  [{ parentageProof: Proof.PROBABLE }, null],
  [{ parentageEvidence: Evidence.PAPERS, parentageProof: Proof.DOCUMENT }, null],
  [{ parentageProof: Proof.FAMILY }, null],
])('tells the strength of the probable parents only', (father, strength) => {
  setFamily(familyWith({ father }));
  expect(parentageStrength(personOf('father'))).toBe(strength);
});
