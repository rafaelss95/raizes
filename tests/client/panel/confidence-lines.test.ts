import { beforeEach, expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { personOf, setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { confidenceLines, notesOutsideParentage } from '#source/client/panel/confidence-lines';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { panelCopy } from '#source/client/texts/panel-texts';
import { familyWith } from '#tests/support/linked-family';

const LINKS_TO_GRANDFATHER = 2;
const PARENTS_NOTE = 'Os pais dele são prováveis. O livro <1> cita os dois.';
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
  expect(html).toContain('<b>Provável</b>');
  expect(html).toContain('>O livro &lt;1&gt; cita os dois.<');
  expect(notesOutsideParentage(personOf('father'))).toStrictEqual(['Lavrador.']);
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
  expect(linesOf('father')).toContain('<b>Documento</b>');
  expect(linesOf('father')).toContain(confidenceTexts.documentReason);
  expect(linesOf('father')).not.toContain('Beto Lago Filho (Vila)');
});

test('lists the weak links on the way to the viewer', () => {
  setFamily(familyWith({ child: proven }));
  const html = linesOf('grandfather');
  expect(html).toContain(confidenceTexts.pathToViewer);
  expect(html).toContain(confidenceTexts.weakPath(1, LINKS_TO_GRANDFATHER));
  expect(html).toContain('data-go-to="father"><span>Beto Lago, filho de Gil Lago Filho</span>');
  expect(html).not.toContain('data-go-to="child"');
});

test('says when the whole way has documents', () => {
  setFamily(familyWith({ child: proven, father: proven }));
  expect(linesOf('grandfather')).toContain(confidenceTexts.provenPath(LINKS_TO_GRANDFATHER));
  expect(linesOf('mother')).toContain(confidenceTexts.provenPath(1));
});

test('goes to the person at the base of the tree without a known viewer', () => {
  setViewer(null);
  setFamily(familyWith({}));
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
  setFamily({ ...familyWith({ father: { isDeceased: true } }), isGuest: true });
  const html = linesOf('grandfather');
  expect(html).toContain(confidenceTexts.guestPath);
  expect(html).toContain('data-go-to="father"');
  expect(html).not.toContain('data-go-to="child"');
  expect(linesOf('child')).toBe('');
});
