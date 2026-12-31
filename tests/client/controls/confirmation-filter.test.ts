import { beforeEach, expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { confirmationIn, isInConfirmation } from '#source/client/controls/confirmation-filter';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { LinkLevel } from '#source/client/family/link-level';
import { familyWithPerson } from '#tests/support/scene-family';

beforeEach(() => {
  setFamily(familyWithPerson('father', { parentageProof: Proof.PROBABLE }));
  viewState.confirmation = null;
});

test('reads only a known level', () => {
  expect(confirmationIn('probable')).toBe(LinkLevel.PROBABLE);
  expect(confirmationIn('all')).toBeNull();
  expect(confirmationIn(null)).toBeNull();
});

test('keeps everyone without a choice', () => {
  expect(isInConfirmation('grandfather')).toBe(true);
});

test.each([
  ['father', true],
  ['child', false],
  ['grandfather', false],
])('tells whether the parents of %s are probable', (id, isMatch) => {
  viewState.confirmation = LinkLevel.PROBABLE;
  expect(isInConfirmation(id)).toBe(isMatch);
});

test('uses the link to a sibling when the parents are not in the tree', () => {
  setFamily(familyWithPerson('grandfather', { siblingProof: Proof.PROBABLE }));
  viewState.confirmation = LinkLevel.PROBABLE;
  expect(isInConfirmation('grandfather')).toBe(true);
});

test.each(Object.values(LinkLevel))('tells a guest no %s link of the living', (level) => {
  setFamily({ ...familyWithPerson('father', { parentageProof: Proof.PROBABLE }), isGuest: true });
  viewState.confirmation = level;
  expect(isInConfirmation('father')).toBe(false);
});
