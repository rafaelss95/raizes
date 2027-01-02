import { beforeEach, expect, test, vi } from 'vitest';
import { registerPageActions } from '#source/client/app/page-actions';
import { hideHelpNote } from '#source/client/controls/help-note';
import { setFamily } from '#source/client/family/family-store';
import { Evidence, Proof } from '#source/client/family/family-types';
import { LinkLevel } from '#source/client/family/link-level';
import { firmestFirst } from '#source/client/family/path-level';
import { startLevelNote } from '#source/client/levels/level-note';
import { levelsHtml } from '#source/client/levels/levels-markup';
import { toldLevelHtml } from '#source/client/levels/told-level';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { levelMoveTexts } from '#source/client/texts/level-move-texts';
import { levelTexts } from '#source/client/texts/level-texts';
import { setBuiltFamily } from '#source/client/tree-changes/changes-store';
import {
  controlLike,
  controlOf,
  controlsLike,
  press,
} from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { bothParents, familyAfter } from '#tests/support/level-change-family';
import { familyWith } from '#tests/support/linked-family';

const chosen = { data: { chosen: 'true' } };

beforeEach(() => {
  startSampleControls();
  hideHelpNote();
  startLevelNote();
});

function openNote(personId: string): void {
  controlOf('person-panel').innerHTML = toldLevelHtml(personId, LinkLevel.PROBABLE, 'Provável');
  press({ data: { help: 'levels' } });
}

test('explains every level, from the firmest to the weakest', () => {
  setFamily(familyWith({}));
  const html = levelsHtml('');
  const places = firmestFirst.map((level) => html.indexOf(levelTexts.meanings[level]));
  expect(places).not.toContain(-1);
  expect(places).toStrictEqual(places.toSorted((one, other) => one - other));
  expect(html).not.toContain('data-chosen');
});

test('marks the level of the person and tells why', () => {
  const notes = ['Os pais são muito prováveis. Só lemos uma cópia. Falta o batismo.'];
  const parents = { parentageEvidence: Evidence.COPY, parentageProof: Proof.PROBABLE };
  setFamily(familyWith({ father: { notes, ...parents } }));
  openNote('father');
  expect(controlLike({ part: 'help-note' }).hidden).toBe(false);
  const row = controlLike(chosen).textContent;
  expect(row).toContain(confidenceTexts.levels[LinkLevel.VERY_PROBABLE]);
  expect(row).toContain('Só lemos uma cópia. Falta o batismo.');
  expect(controlsLike(chosen)).toHaveLength(1);
});

test('marks the level of a sibling who is only probable', () => {
  const notes = ['O parentesco com Clara é provável. Só um relato. Falta o nome completo.'];
  setFamily(familyWith({ aunt: { notes, siblingProof: Proof.PROBABLE } }));
  openNote('aunt');
  expect(controlLike(chosen).textContent).toContain('Só um relato. Falta o nome completo.');
});

test('leads to what changed, only when something did', () => {
  const openLevelChanges = vi.fn<() => void>();
  registerPageActions({ openLevelChanges });
  const family = familyAfter(bothParents);
  setFamily(family);
  setBuiltFamily(family, { entries: [] });
  openNote('father');
  press({ data: { levelChanges: '' } });
  expect(openLevelChanges).toHaveBeenCalledOnce();
  expect(controlLike({ part: 'help-note' }).hidden).toBe(true);
  setFamily(familyAfter([]));
  openNote('father');
  expect(controlLike({ part: 'help-note' }).textContent).not.toContain(levelMoveTexts.see);
});
