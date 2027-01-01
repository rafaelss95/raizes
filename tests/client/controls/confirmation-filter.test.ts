import { beforeEach, expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import {
  chosenConfirmations,
  confirmationsIn,
  confirmationsWith,
  hasConfirmationFilter,
  isInConfirmation,
  isOpeningConfirmation,
  openingConfirmations,
} from '#source/client/controls/confirmation-filter';
import { setFamily } from '#source/client/family/family-store';
import { Evidence, Proof } from '#source/client/family/family-types';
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

test('opens only with the confirmed', () => {
  expect(openingConfirmations).toStrictEqual([LinkLevel.DOCUMENT, LinkLevel.FAMILY]);
  expect(isOpeningConfirmation(openingConfirmations)).toBe(true);
  expect(isOpeningConfirmation([LinkLevel.DOCUMENT, LinkLevel.PROBABLE])).toBe(false);
  expect(isOpeningConfirmation(firmestFirst)).toBe(false);
});

test.each([
  [Evidence.BOOK, firmestFirst],
  [Evidence.COPY, [LinkLevel.DOCUMENT, LinkLevel.FAMILY, LinkLevel.VERY_PROBABLE]],
])('turns on the levels up to who has only a %s', (parentageEvidence, levels) => {
  setFamily(familyWithPerson('father', { parentageEvidence, parentageProof: Proof.PROBABLE }));
  viewState.confirmations = openingConfirmations;
  expect(confirmationsWith('grandfather')).toStrictEqual(levels);
});

test('keeps what was chosen, and turns on everything for who has no level', () => {
  viewState.confirmations = [LinkLevel.PROBABLE];
  expect(confirmationsWith('father')).toStrictEqual([
    LinkLevel.DOCUMENT,
    LinkLevel.FAMILY,
    LinkLevel.PROBABLE,
  ]);
  expect(confirmationsWith('stranger')).toStrictEqual(firmestFirst);
});

test('keeps in the opening the living that a guest sees without a level', () => {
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
