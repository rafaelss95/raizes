import { screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { setAccessRole } from '#source/client/access/access-role';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { personOf, setFamily } from '#source/client/family/family-store';
import { Evidence, Proof } from '#source/client/family/family-types';
import { LinkLevel } from '#source/client/family/link-level';
import { notesOutsideParentage } from '#source/client/panel/weak-parentage';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { panelCopy } from '#source/client/texts/panel-texts';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { lineWith, showSheet } from '#tests/client/features/person-sheet/shown-sheet';
import { buttonNamed, buttonsNamed } from '#tests/client/windows/served-screen';
import { roleAs } from '#tests/support/access-role';
import { familyWith } from '#tests/support/linked-family';

const PARENTS_NOTE =
  'Os pais dele são prováveis. O livro <1> cita os dois. Falta o batismo de Beto.';
const { missing, parents, siblings, unlink, why } = confidenceTexts;
const probable = { parentageProof: Proof.PROBABLE };
const proven = { proof: Proof.ORIGINAL };

function parentageOf(id: string): string | undefined {
  showSheet(id);
  return lineWith(parents);
}

function dashes(): ReadonlyArray<LinkLevel | string | undefined> {
  return screen.queryAllByTestId('level-line').map(({ dataset }) => dataset.level);
}

beforeEach(() => {
  setAccessRole(roleAs(AccessProfile.FAMILY));
  setViewer('child');
  viewState.rootId = 'child';
});

test('explains the level with the note about the parents and tells it once', () => {
  const notes = [PARENTS_NOTE, 'Lavrador.'];
  setFamily(familyWith({ father: { notes, parentageProof: Proof.PROBABLE } }));
  const text = parentageOf('father');
  expect(dashes()).toStrictEqual(['probable']);
  expect(text).toContain('Provável');
  expect(text).toContain(`${why}: O livro <1> cita os dois.`);
  expect(text).toContain(`${missing}: o batismo de Beto.`);
  expect(lineWith(panelCopy.notes)).toBe(`${panelCopy.notes}|Lavrador.`);
});

test('tells the level of each parent and offers the explanation', () => {
  const copied = { parentageEvidence: Evidence.COPY, parentageProof: Proof.PROBABLE };
  setFamily(familyWith({ child: { ...copied, familyParent: 'mother' }, father: proven }));
  expect(parentageOf('child')).toContain('Pai: muito provável');
  expect(lineWith(parents)).toContain('Mãe: confirmado pela família');
  expect(buttonsNamed(panelCopy.helpWith('Pai: muito provável'))).toHaveLength(1);
});

test('tells apart a very probable mother from a probable father', () => {
  const strongerParent = { evidence: Evidence.MATCH, id: 'mother' };
  const child = { ...probable, parentageEvidence: Evidence.PAPERS, strongerParent };
  setFamily(familyWith({ child, father: proven }));
  expect(parentageOf('child')).toContain('Pai: provável');
  expect(lineWith(parents)).toContain('Mãe: muito provável');
});

test('keeps the note of someone without a level', () => {
  setFamily(familyWith({ grandfather: { notes: [PARENTS_NOTE] } }));
  expect(notesOutsideParentage(personOf('grandfather'))).toStrictEqual([PARENTS_NOTE]);
});

test('says nothing of parents that a document confirms, and keeps the note about them', () => {
  setFamily(familyWith({ father: { ...proven, notes: [PARENTS_NOTE] } }));
  expect(parentageOf('father')).toBeUndefined();
  expect(lineWith(panelCopy.notes)).toContain(PARENTS_NOTE);
});

test('takes what the family confirms as sure, without a dashed line', () => {
  setFamily(familyWith({ child: proven }));
  expect(parentageOf('father')).toContain(confidenceTexts.levels[LinkLevel.FAMILY]);
  expect(dashes()).toStrictEqual(['none']);
});

test('tells apart a probable father from a mother the family confirms', () => {
  setFamily(familyWith({ child: { ...probable, familyParent: 'mother' } }));
  viewState.rootId = 'mother';
  setViewer('mother');
  expect(parentageOf('child')).toContain('Pai: provável');
  expect(lineWith(parents)).toContain('Mãe: confirmado pela família');
});

test('tells why a sibling is only probable', () => {
  const notes = [
    'O parentesco com Clara é provável. Só um relato. Falta o nome completo.',
    'Bordava.',
  ];
  setFamily(familyWith({ aunt: { notes, siblingProof: Proof.PROBABLE } }));
  showSheet('aunt');
  const text = lineWith(siblings);
  expect(text).toContain('Com Clara: provável');
  expect(text).toContain(`${why}: Só um relato.`);
  expect(text).toContain(`${missing}: o nome completo.`);
  expect(lineWith(panelCopy.notes)).toBe(`${panelCopy.notes}|Bordava.`);
});

test('keeps the note about a sibling whose link is not probable', () => {
  const notes = ['O parentesco com Clara é provável. Só um relato.'];
  setFamily(familyWith({ aunt: { notes, siblingProof: Proof.DOCUMENT } }));
  showSheet('aunt');
  expect(lineWith(siblings)).toBeUndefined();
  expect(notesOutsideParentage(personOf('aunt'))).toStrictEqual(notes);
});

test('offers only to who may edit to discard a probable link', () => {
  const openUnlink = vi.fn<(id: string) => void>();
  registerPageActions({ openUnlink });
  setFamily(familyWith({ father: { parentageProof: Proof.PROBABLE } }));
  showSheet('father');
  expect(buttonsNamed(new RegExp(unlink, 'u'))).toStrictEqual([]);
  setAccessRole(roleAs(AccessProfile.OWNER));
  showSheet('father');
  const [discard] = buttonsNamed(new RegExp(unlink, 'u'));
  discard?.click();
  expect(openUnlink).toHaveBeenCalledExactlyOnceWith('father');
  expect(buttonNamed(panelCopy.edit)).toBeVisible();
  setFamily(familyWith({ father: { parentageProof: Proof.DOCUMENT } }));
  showSheet('father');
  expect(buttonsNamed(new RegExp(unlink, 'u'))).toStrictEqual([]);
});
