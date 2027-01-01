import { beforeEach, expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import {
  chosenConfirmations,
  confirmationsIn,
  hasConfirmationFilter,
  isInConfirmation,
  openingConfirmations,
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
  expect(confirmationsIn('other')).toStrictEqual(openingConfirmations);
  expect(confirmationsIn(null)).toStrictEqual(openingConfirmations);
});

test('goes back to every level when the last one is taken out', () => {
  expect(chosenConfirmations([LinkLevel.PROBABLE])).toStrictEqual([LinkLevel.PROBABLE]);
  expect(chosenConfirmations([])).toStrictEqual(firmestFirst);
});

test('opens without the probable, and keeps the living that a guest sees without a level', () => {
  viewState.confirmations = openingConfirmations;
  expect(isInConfirmation('father')).toBe(true);
  expect(isInConfirmation('grandfather')).toBe(false);
  setFamily({ ...familyWithPerson('father', { parentageProof: Proof.PROBABLE }), isGuest: true });
  expect(isInConfirmation('father')).toBe(true);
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
