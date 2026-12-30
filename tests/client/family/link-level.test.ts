import { beforeEach, expect, test } from 'vitest';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import {
  isWeakLink,
  isWeakLinkBetween,
  LinkLevel,
  parentageLevel,
} from '#source/client/family/link-level';
import { weakLinkWords } from '#source/client/family/link-words';
import { familyWith } from '#tests/support/linked-family';
import { sampleFamily } from '#tests/support/sample-family';

beforeEach(() => {
  setFamily(sampleFamily);
});

test.each([
  [Proof.BOOK, LinkLevel.PROBABLE, true],
  [Proof.CERTIFICATE, LinkLevel.DOCUMENT, false],
  [Proof.DOCUMENT, LinkLevel.DOCUMENT, false],
  [Proof.FAMILY, LinkLevel.FAMILY, false],
  [Proof.INDEXED, LinkLevel.PROBABLE, true],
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

test('tells a guest nothing about the link of someone alive', () => {
  setFamily({ ...familyWith({ father: { isDeceased: true } }), isGuest: true });
  expect(parentageLevel('child')).toBeNull();
  expect(parentageLevel('father')).toBe(LinkLevel.FAMILY);
});
