import { beforeEach, expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { LinkLevel } from '#source/client/family/link-level';
import { LimbKind } from '#source/client/tree/canopy-types';
import { leadsToConfirmation } from '#source/client/tree/confirmation-limbs';
import { familyWithPerson } from '#tests/support/scene-family';

beforeEach(() => {
  viewState.confirmation = LinkLevel.PROBABLE;
});

test('opens no limb without a choice', () => {
  setFamily(familyWithPerson('father', { parentageProof: Proof.PROBABLE }));
  viewState.confirmation = null;
  expect(leadsToConfirmation(LimbKind.PARENTS, 'child')).toBe(false);
});

test.each([
  [LimbKind.PARENTS, 'child', true],
  [LimbKind.PARENTS, 'father', false],
  [LimbKind.CHILDREN, 'grandfather', true],
  [LimbKind.SIBLINGS, 'child', false],
])('follows the limb of %s of %s to a probable father', (kind, id, isOpen) => {
  setFamily(familyWithPerson('father', { parentageProof: Proof.PROBABLE }));
  expect(leadsToConfirmation(kind, id)).toBe(isOpen);
});

test('follows the limb of the siblings', () => {
  setFamily(familyWithPerson('half', { parentageProof: Proof.PROBABLE }));
  expect(leadsToConfirmation(LimbKind.SIBLINGS, 'child')).toBe(true);
});
