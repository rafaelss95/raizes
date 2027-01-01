import { beforeEach, expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { personOf, setFamily } from '#source/client/family/family-store';
import { Evidence, Proof } from '#source/client/family/family-types';
import { confidenceLines, notesOutsideParentage } from '#source/client/panel/confidence-lines';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { familyWith } from '#tests/support/linked-family';

const PARENTS_NOTE =
  'Os pais dele são prováveis. O livro <1> cita os dois. Falta o batismo de Beto.';
const probable = { parentageProof: Proof.PROBABLE };
const proven = { proof: Proof.ORIGINAL };

function linesOf(id: string): string {
  return confidenceLines(personOf(id)).join('');
}

beforeEach(() => {
  setViewer('child');
  viewState.rootId = 'child';
});

test('explains the level with the note about the parents and tells it once', () => {
  const notes = [PARENTS_NOTE, 'Lavrador.'];
  setFamily(familyWith({ father: { notes, parentageProof: Proof.PROBABLE } }));
  const html = linesOf('father');
  expect(html).toContain('data-level="probable"');
  expect(html).toContain('>Provável</b>');
  expect(html).toContain(`>${confidenceTexts.why}:</b> O livro &lt;1&gt; cita os dois.<`);
  expect(html).toContain(`>${confidenceTexts.missing}:</b> o batismo de Beto.<`);
  expect(notesOutsideParentage(personOf('father'))).toStrictEqual(['Lavrador.']);
});

test('tells the level of each parent and offers the explanation', () => {
  const parents = { parentageEvidence: Evidence.COPY, parentageProof: Proof.PROBABLE };
  setFamily(familyWith({ child: { ...parents, familyParent: 'mother' }, father: proven }));
  expect(linesOf('child')).toContain('>Pai: muito provável</b>');
  expect(linesOf('child')).toContain('>Mãe: confirmado pela família</b>');
  expect(linesOf('father')).not.toContain('data-levels');
});

test('tells apart a very probable mother from a probable father', () => {
  const strongerParent = { evidence: Evidence.MATCH, id: 'mother' };
  const parents = { ...probable, parentageEvidence: Evidence.PAPERS, strongerParent };
  setFamily(familyWith({ child: parents, father: proven }));
  expect(linesOf('child')).toContain('>Pai: provável</b>');
  expect(linesOf('child')).toContain('>Mãe: muito provável</b>');
});

test('keeps the note of someone without a level', () => {
  setFamily(familyWith({ grandfather: { notes: [PARENTS_NOTE] } }));
  expect(notesOutsideParentage(personOf('grandfather'))).toStrictEqual([PARENTS_NOTE]);
});

test('says nothing of parents that a document confirms, and keeps the note about them', () => {
  setFamily(familyWith({ father: { ...proven, notes: [PARENTS_NOTE] } }));
  expect(linesOf('father')).toBe('');
  expect(notesOutsideParentage(personOf('father'))).toStrictEqual([PARENTS_NOTE]);
});

test('takes what the family confirms as sure, without a dashed line', () => {
  setFamily(familyWith({ child: proven }));
  expect(linesOf('father')).toContain('>Confirmado pela família</b>');
  expect(linesOf('father')).toContain('data-level="family"');
});

test('tells apart a probable father from a mother the family confirms', () => {
  setFamily(familyWith({ child: { ...probable, familyParent: 'mother' } }));
  viewState.rootId = 'mother';
  setViewer('mother');
  const html = linesOf('child');
  expect(html).toContain('>Pai: provável</b>');
  expect(html).toContain('>Mãe: confirmado pela família</b>');
});

test('tells why a sibling is only probable', () => {
  const notes = [
    'O parentesco com Clara é provável. Só um relato. Falta o nome completo.',
    'Bordava.',
  ];
  setFamily(familyWith({ aunt: { notes, siblingProof: Proof.PROBABLE } }));
  const html = linesOf('aunt');
  expect(html).toContain('>Com Clara: provável</b>');
  expect(html).toContain(`>${confidenceTexts.why}:</b> Só um relato.<`);
  expect(html).toContain(`>${confidenceTexts.missing}:</b> o nome completo.<`);
  expect(notesOutsideParentage(personOf('aunt'))).toStrictEqual(['Bordava.']);
});

test('keeps the note about a sibling whose link is not probable', () => {
  const notes = ['O parentesco com Clara é provável. Só um relato.'];
  setFamily(familyWith({ aunt: { notes, siblingProof: Proof.DOCUMENT } }));
  expect(linesOf('aunt')).not.toContain('Com Clara');
  expect(notesOutsideParentage(personOf('aunt'))).toStrictEqual(notes);
});

test('offers to discard only a probable link', () => {
  setFamily(familyWith({ father: { parentageProof: Proof.PROBABLE } }));
  expect(linesOf('father')).toContain('data-element="unlink-from-panel"');
  setFamily(familyWith({ father: { parentageProof: Proof.DOCUMENT } }));
  expect(linesOf('father')).not.toContain('unlink-from-panel');
});
