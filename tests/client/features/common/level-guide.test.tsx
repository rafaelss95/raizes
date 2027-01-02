import { cleanup, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { registerPageActions } from '#source/client/app/page-actions';
import { setFamily } from '#source/client/family/family-store';
import { Evidence, Proof } from '#source/client/family/family-types';
import { LinkLevel } from '#source/client/family/link-level';
import { firmestFirst } from '#source/client/family/path-level';
import { ExplainedLevel } from '#source/client/features/common/level-guide';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { levelMoveTexts } from '#source/client/texts/level-move-texts';
import { levelTexts } from '#source/client/texts/level-texts';
import { panelCopy } from '#source/client/texts/panel-texts';
import { setBuiltFamily } from '#source/client/tree-changes/changes-store';
import { pressAndWait, buttonsNamed } from '#tests/client/windows/served-screen';
import { bothParents, familyAfter } from '#tests/support/level-change-family';
import { familyWith } from '#tests/support/linked-family';

const WORDS = 'Provável';

function chosenTexts(): ReadonlyArray<string> {
  return screen
    .getAllByTestId('level-list-item')
    .flatMap(({ dataset, textContent }) => (dataset.chosen === 'true' ? [textContent] : []));
}

async function openGuide(personId: string): Promise<void> {
  cleanup();
  render(<ExplainedLevel level={LinkLevel.PROBABLE} personId={personId} words={WORDS} />);
  await pressAndWait(panelCopy.helpWith(WORDS));
}

test('explains every level, from the firmest to the weakest', async () => {
  setFamily(familyWith({}));
  await openGuide('nobody');
  const text = screen.getByRole('dialog').textContent;
  const places = firmestFirst.map((level) => text.indexOf(levelTexts.meanings[level]));
  expect(places).not.toContain(-1);
  expect(places).toStrictEqual(places.toSorted((one, other) => one - other));
  expect(chosenTexts()).toStrictEqual([]);
});

test('marks the level of the person and tells why', async () => {
  const notes = ['Os pais são muito prováveis. Só lemos uma cópia. Falta o batismo.'];
  const parents = { parentageEvidence: Evidence.COPY, parentageProof: Proof.PROBABLE };
  setFamily(familyWith({ father: { notes, ...parents } }));
  await openGuide('father');
  const [chosen, ...others] = chosenTexts();
  expect(chosen).toContain(confidenceTexts.levels[LinkLevel.VERY_PROBABLE]);
  expect(chosen).toContain('Só lemos uma cópia. Falta o batismo.');
  expect(others).toStrictEqual([]);
});

test('marks the level of a sibling who is only probable', async () => {
  const notes = ['O parentesco com Clara é provável. Só um relato. Falta o nome completo.'];
  setFamily(familyWith({ aunt: { notes, siblingProof: Proof.PROBABLE } }));
  await openGuide('aunt');
  const [chosen] = chosenTexts();
  expect(chosen).toContain('Só um relato. Falta o nome completo.');
});

test('leads to what changed, only when something did', async () => {
  const openLevelChanges = vi.fn<() => void>();
  registerPageActions({ openLevelChanges });
  setBuiltFamily(familyAfter(bothParents), { entries: [], failure: null });
  await openGuide('father');
  await pressAndWait(levelMoveTexts.see);
  expect(openLevelChanges).toHaveBeenCalledOnce();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  setBuiltFamily(familyAfter([]), { entries: [], failure: null });
  await openGuide('father');
  expect(buttonsNamed(levelMoveTexts.see)).toStrictEqual([]);
});
