import { beforeEach, expect, test } from 'vitest';
import { setFamily } from '#source/client/family/family-store';
import { Evidence, Proof } from '#source/client/family/family-types';
import {
  isWeakLink,
  isWeakLinkBetween,
  LinkLevel,
  parentageLevel,
  parentLevel,
  weakLevelBetween,
} from '#source/client/family/link-level';
import { weakLinkWords } from '#source/client/family/link-words';
import { familyWith } from '#tests/support/linked-family';
import { sampleFamily } from '#tests/support/sample-family';

beforeEach(() => setFamily(sampleFamily));

test.each([
  [Proof.BOOK, LinkLevel.PROBABLE, true],
  [Proof.CERTIFICATE, LinkLevel.DOCUMENT, false],
  [Proof.DOCUMENT, LinkLevel.DOCUMENT, false],
  [Proof.FAMILY, LinkLevel.FAMILY, false],
  [Proof.INDEXED, LinkLevel.VERY_PROBABLE, true],
  [Proof.ORIGINAL, LinkLevel.DOCUMENT, false],
  [Proof.PROBABLE, LinkLevel.PROBABLE, true],
])('gives the proof %s the level %s', (proof, level, isWeak) => {
  setFamily(familyWith({ child: { proof } }));
  expect(parentageLevel('child')).toBe(level);
  expect(isWeakLink('child')).toBe(isWeak);
});

test('prefers the proof of the parents to the proof of the person', () => {
  setFamily(familyWith({ child: { parentageProof: Proof.PROBABLE, proof: Proof.ORIGINAL } }));
  expect(parentageLevel('child')).toBe(LinkLevel.PROBABLE);
  expect(weakLinkWords('child')).toBe('parentesco: provável');
});

test.each([
  [Evidence.BOOK, LinkLevel.PROBABLE],
  [Evidence.COPY, LinkLevel.VERY_PROBABLE],
  [Evidence.MATCH, LinkLevel.VERY_PROBABLE],
  [Evidence.PAPERS, LinkLevel.PROBABLE],
])('gives the evidence %s the level %s', (parentageEvidence, level) => {
  setFamily(familyWith({ child: { parentageEvidence, parentageProof: Proof.PROBABLE } }));
  expect(weakLevelBetween('father', 'child')).toBe(level);
  setFamily(familyWith({ child: { parentageEvidence, parentageProof: Proof.DOCUMENT } }));
  expect(weakLevelBetween('father', 'child')).toBeNull();
});

test('has no level without parents', () => {
  expect(parentageLevel('grandfather')).toBeNull();
  expect(weakLinkWords('grandfather')).toBeNull();
});

test('marks only the link of a child to a parent', () => {
  setFamily(familyWith({ child: { parentageProof: Proof.PROBABLE } }));
  expect(isWeakLinkBetween('father', 'child')).toBe(true);
  expect(isWeakLinkBetween('child', 'child')).toBe(false);
  expect(isWeakLinkBetween('mother', 'aunt')).toBe(false);
});

test('keeps the parent the family confirms apart from the probable one', () => {
  setFamily(familyWith({ child: { familyParent: 'mother', parentageProof: Proof.PROBABLE } }));
  expect(parentLevel('mother', 'child')).toBe(LinkLevel.FAMILY);
  expect(isWeakLinkBetween('mother', 'child')).toBe(false);
  expect(isWeakLinkBetween('father', 'child')).toBe(true);
  expect(weakLinkWords('child')).toBe('parentesco com o pai: provável');
});

test('gives one parent a stronger level and lets the weakest stand for both', () => {
  const strongerParent = { evidence: Evidence.MATCH, id: 'mother' };
  const parents = { parentageEvidence: Evidence.PAPERS, parentageProof: Proof.PROBABLE };
  setFamily(familyWith({ child: { ...parents, strongerParent } }));
  expect(parentLevel('mother', 'child')).toBe(LinkLevel.VERY_PROBABLE);
  expect(parentLevel('father', 'child')).toBe(LinkLevel.PROBABLE);
  expect(parentageLevel('child')).toBe(LinkLevel.PROBABLE);
  setFamily(familyWith({ child: { ...parents, parentageProof: Proof.DOCUMENT, strongerParent } }));
  expect(parentLevel('mother', 'child')).toBe(LinkLevel.DOCUMENT);
});

test('confirms only the parent a document names', () => {
  const strongerParent = { evidence: Evidence.DOCUMENT, id: 'mother' };
  const parents = { parentageEvidence: Evidence.MATCH, parentageProof: Proof.PROBABLE };
  setFamily(familyWith({ child: { ...parents, strongerParent } }));
  expect(parentLevel('mother', 'child')).toBe(LinkLevel.DOCUMENT);
  expect(parentLevel('father', 'child')).toBe(LinkLevel.VERY_PROBABLE);
  expect(parentageLevel('child')).toBe(LinkLevel.VERY_PROBABLE);
  expect(weakLinkWords('child')).toBe('parentesco com o pai: muito provável');
});

test('takes a single parent the family confirms as confirmed', () => {
  setFamily(
    familyWith({
      companion: { familyParent: 'aunt', mother: 'aunt', parentageProof: Proof.PROBABLE },
    }),
  );
  expect(parentageLevel('companion')).toBe(LinkLevel.FAMILY);
  expect(weakLinkWords('companion')).toBeNull();
});

test('marks a probable sibling from both sides', () => {
  setFamily(familyWith({ aunt: { siblingProof: Proof.PROBABLE } }));
  expect(isWeakLinkBetween('mother', 'aunt')).toBe(true);
  expect(isWeakLinkBetween('aunt', 'mother')).toBe(true);
  expect(isWeakLinkBetween('aunt', 'father')).toBe(false);
});

test('tells a guest nothing about the link of someone alive', () => {
  setFamily({ ...familyWith({ father: { isDeceased: true } }), isGuest: true });
  expect(parentageLevel('child')).toBeNull();
  expect(parentageLevel('father')).toBe(LinkLevel.FAMILY);
});
