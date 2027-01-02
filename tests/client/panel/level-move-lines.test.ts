import { expect, test } from 'vitest';
import { pageAction } from '#source/client/app/page-actions';
import { Proof } from '#source/client/family/family-types';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf } from '#tests/client/controls/fakes/controls-page';
import { bothParents, familyAfter } from '#tests/support/level-change-family';

test('tells in the sheet when the level of the parents last changed', () => {
  openWholePage({ family: familyAfter(bothParents) });
  pageAction('openPerson')('father');
  expect(controlOf('level-moves').textContent).toContain('Subiu em 04/03/2026');
});

test('hides from the sheet a change that no longer holds', () => {
  openWholePage({ family: familyAfter(bothParents, { parentageProof: Proof.DOCUMENT }) });
  pageAction('openPerson')('father');
  expect(controlOf('level-moves').hidden).toBe(true);
});
