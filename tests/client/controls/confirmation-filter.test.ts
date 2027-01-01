import { beforeEach, expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import {
  confirmationsIn,
  hasConfirmationFilter,
  isInConfirmation,
} from '#source/client/controls/confirmation-filter';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { LinkLevel } from '#source/client/family/link-level';
import { firmestFirst } from '#source/client/family/path-level';
import { familyWithPerson } from '#tests/support/scene-family';

beforeEach(() => {
  setFamily(familyWithPerson('father', { parentageProof: Proof.PROBABLE }));
  viewState.confirmations = firmestFirst;
  viewState.rootId = 'child';
});

test('reads only the known levels, in one order', () => {
  expect(confirmationsIn('probable,document,other')).toStrictEqual([
    LinkLevel.DOCUMENT,
    LinkLevel.PROBABLE,
  ]);
  expect(confirmationsIn('other')).toStrictEqual(firmestFirst);
  expect(confirmationsIn(null)).toStrictEqual(firmestFirst);
});

test('keeps everyone while every level is chosen', () => {
  expect(hasConfirmationFilter()).toBe(false);
  expect(isInConfirmation('grandfather')).toBe(true);
});

test.each([
  ['grandfather', true],
  ['father', false],
])('tells whether the way to %s has a probable link', (id, isMatch) => {
  viewState.confirmations = [LinkLevel.PROBABLE];
  expect(isInConfirmation(id)).toBe(isMatch);
  viewState.confirmations = [LinkLevel.DOCUMENT, LinkLevel.FAMILY];
  expect(isInConfirmation(id)).toBe(!isMatch);
});

test.each(firmestFirst)('tells a guest no %s way to the living', (level) => {
  setFamily({ ...familyWithPerson('father', { parentageProof: Proof.PROBABLE }), isGuest: true });
  viewState.confirmations = [level];
  expect(isInConfirmation('father')).toBe(false);
});
