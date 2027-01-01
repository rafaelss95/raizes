import { beforeEach, expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import {
  confirmationsIn,
  hasConfirmationFilter,
  hasEveryLevel,
  isConfirmationNarrowed,
  isInConfirmation,
  isKeptByConfirmation,
  usualLevels,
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
  expect(confirmationsIn('other')).toStrictEqual(usualLevels);
  expect(confirmationsIn(null)).toStrictEqual(usualLevels);
});

test('keeps everyone while every level is chosen', () => {
  expect(hasEveryLevel()).toBe(true);
  expect(hasConfirmationFilter()).toBe(true);
  expect(isConfirmationNarrowed()).toBe(false);
  expect(isInConfirmation('grandfather')).toBe(true);
});

test('leaves the probable out of the light at first, and out of nothing else', () => {
  viewState.confirmations = confirmationsIn(null);
  expect(hasConfirmationFilter()).toBe(false);
  expect(isInConfirmation('grandfather')).toBe(false);
  expect(isInConfirmation('father')).toBe(true);
  expect(isKeptByConfirmation('grandfather')).toBe(true);
});

test('keeps the living in the light of a guest at first', () => {
  setFamily({ ...familyWithPerson('father', { parentageProof: Proof.PROBABLE }), isGuest: true });
  viewState.confirmations = usualLevels;
  expect(isInConfirmation('father')).toBe(true);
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
