import { beforeEach, expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { personOf, setFamily } from '#source/client/family/family-store';
import { Evidence, Proof } from '#source/client/family/family-types';
import { confidenceLines, notesOutsideParentage } from '#source/client/panel/confidence-lines';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { panelCopy } from '#source/client/texts/panel-texts';
import { familyWith } from '#tests/support/linked-family';

const LINKS_TO_GRANDFATHER = 2;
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
  expect(html).toContain('dashed-line');
  expect(html).toContain('>Provável</b>');
  expect(html).toContain(`>${confidenceTexts.why}:</b> O livro &lt;1&gt; cita os dois.<`);
  expect(html).toContain(`>${confidenceTexts.missing}:</b> o batismo de Beto.<`);
  expect(notesOutsideParentage(personOf('father'))).toStrictEqual(['Lavrador.']);
});

test('offers the explanation of the evidence only on the probable parent', () => {
  const parents = { parentageEvidence: Evidence.COPY, parentageProof: Proof.PROBABLE };
  setFamily(familyWith({ child: { ...parents, familyParent: 'mother' }, father: proven }));
  expect(linesOf('child').match(/data-evidence="strong"/gu)).toHaveLength(1);
  expect(linesOf('father')).not.toContain('data-evidence');
});

test('keeps the note of someone without a level', () => {
  setFamily(familyWith({ grandfather: { notes: [PARENTS_NOTE] } }));
  expect(notesOutsideParentage(personOf('grandfather'))).toStrictEqual([PARENTS_NOTE]);
});

test('explains the level with the birth of the person, or with the proof alone', () => {
  const sources = ['Casamento de Beto Lago', 'Certidão de nascimento de Beto Lago (Vila)'];
  setFamily(familyWith({ child: proven, father: { ...proven, sources } }));
  expect(linesOf('father')).toContain('solid-line');
  expect(linesOf('father')).toContain('Certidão de nascimento de Beto Lago (Vila)');
  expect(linesOf('child')).toContain(panelCopy.proofOriginal);
});

test('does not take the record of a longer name as the one of the person', () => {
  const sources = ['Certidão de nascimento de Beto Lago Filho (Vila)'];
  setFamily(familyWith({ father: { parentageProof: Proof.DOCUMENT, sources } }));
  expect(linesOf('father')).toContain('>Confirmado por documento</b>');
  expect(linesOf('father')).toContain(confidenceTexts.documentReason);
  expect(linesOf('father')).not.toContain('Beto Lago Filho (Vila)');
});

test('lists the weak links on the way to the viewer', () => {
  setFamily(familyWith({ child: proven, father: probable }));
  const html = linesOf('grandfather');
  expect(html).toContain(confidenceTexts.pathToViewer);
  expect(html).toContain(confidenceTexts.weakPath(1, LINKS_TO_GRANDFATHER));
  expect(html).toContain('data-go-to="father"><span>Beto Lago, filho de Gil Lago Filho</span>');
  expect(html).not.toContain('data-go-to="child"');
});

test('says when the whole way has documents', () => {
  setFamily(familyWith({ child: proven, father: proven }));
  expect(linesOf('grandfather')).toContain(confidenceTexts.provenPath(LINKS_TO_GRANDFATHER, 0));
  expect(linesOf('mother')).toContain(confidenceTexts.provenPath(1, 0));
});

test('takes what the family confirms as sure, without a dashed line', () => {
  setFamily(familyWith({ child: proven }));
  expect(linesOf('father')).toContain('solid-line');
  expect(linesOf('father')).toContain('>Confirmado pela família</b>');
  expect(linesOf('father')).toContain(confidenceTexts.familyReason);
  expect(linesOf('grandfather')).toContain(confidenceTexts.provenPath(1, 1));
});

test('tells the reason of a probable link on the way', () => {
  setFamily(familyWith({ child: proven, father: { ...probable, notes: [PARENTS_NOTE] } }));
  expect(linesOf('grandfather')).toContain('>Provável: o livro &lt;1&gt; cita os dois.<');
});

test('goes to the person at the base of the tree without a known viewer', () => {
  setViewer(null);
  setFamily(familyWith({ child: probable }));
  expect(linesOf('mother')).toContain(confidenceTexts.pathTo('Ana Clara'));
  expect(linesOf('mother')).toContain(confidenceTexts.weakPath(1, 1));
});

test('has no way to the viewer or to who is not a blood relative', () => {
  setFamily(familyWith({}));
  expect(linesOf('child')).not.toContain(confidenceTexts.pathToViewer);
  expect(confidenceLines(personOf('companion'))).toStrictEqual([]);
});

test('counts for a guest only the links between who has died', () => {
  setViewer(null);
  setFamily({ ...familyWith({ father: { ...probable, isDeceased: true } }), isGuest: true });
  const html = linesOf('grandfather');
  expect(html).toContain(confidenceTexts.guestPath);
  expect(html).toContain('data-go-to="father"');
  expect(html).not.toContain('data-go-to="child"');
  expect(linesOf('child')).toBe('');
});

test('tells apart a probable father from a mother the family confirms', () => {
  setFamily(familyWith({ child: { ...probable, familyParent: 'mother' } }));
  viewState.rootId = 'mother';
  setViewer('mother');
  const html = linesOf('child');
  expect(html).toContain('>Pai: provável</b>');
  expect(html).toContain('>Mãe: confirmado pela família</b>');
  expect(html).toContain('O elo está confirmado pela família.');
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
