import { beforeEach, expect, test } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { viewState } from '#source/client/app/view-state';
import { Proof } from '#source/client/family/family-types';
import { levelMoveTexts } from '#source/client/texts/level-move-texts';
import { setBuiltFamily } from '#source/client/tree-changes/changes-store';
import { lineWith, showSheet } from '#tests/client/features/person-sheet/shown-sheet';
import { bothParents, familyAfter } from '#tests/support/level-change-family';

const { heading } = levelMoveTexts;

function lineOfFather(family: Family): string | undefined {
  setBuiltFamily(family, { entries: [], failure: null });
  showSheet('father');
  return lineWith(heading);
}

beforeEach(() => {
  viewState.rootId = 'child';
});

test('tells when the level of the parents last changed', () =>
  expect(lineOfFather(familyAfter(bothParents))).toContain('Subiu em 04/03/2026'));

test('hides a change that no longer holds, and every change from a guest', () => {
  const proven = familyAfter(bothParents, { parentageProof: Proof.DOCUMENT });
  expect(lineOfFather(proven)).toBeUndefined();
  expect(lineOfFather({ ...familyAfter(bothParents), isGuest: true })).toBeUndefined();
});
