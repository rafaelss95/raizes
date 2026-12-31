import { expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { Proof } from '#source/client/family/family-types';
import { cardCopy } from '#source/client/texts/card-texts';
import { treeCopy } from '#source/client/texts/tree-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlMatching, controlsMatching } from '#tests/client/controls/fakes/controls-page';
import { familyWithPerson } from '#tests/support/scene-family';

function dotTitle(changes: Partial<Person>): string {
  openWholePage({ family: familyWithPerson('grandfather', changes) });
  return controlMatching('[data-id="grandfather"] .fact-dot').getAttribute('title') ?? '';
}

test('writes the name, the years and the kinship on a card', () => {
  openWholePage();
  const card = controlMatching('[data-element="world"] [data-id="grandfather"]');
  expect(card.textContent).toContain('Lago');
  expect(card.textContent).toContain('1930');
  expect(card.getAttribute('aria-label')).toContain('Gil Lago Filho');
  openWholePage({ search: '?start=father' });
  expect(controlMatching('[data-element="world"] [data-id="father"]').textContent).toContain(
    treeCopy.shortRoot,
  );
});

test.each(['canopy', 'lines'])('says that no record tells a surname in %s', (view) => {
  const search = `?view=${view}&reach=complete`;
  openWholePage({ family: familyWithPerson('grandfather', { name: 'Gil' }), search });
  const card = '[data-element="world"] [data-id="grandfather"]';
  expect(controlMatching(card).textContent).toContain(cardCopy.missingSurname);
  openWholePage({ search });
  expect(controlMatching(card).textContent).not.toContain(cardCopy.missingSurname);
});

test.each(['canopy', 'lines'])('gives a dashed edge past a probable link in %s', (view) => {
  const search = `?view=${view}`;
  const card = '[data-element="world"] [data-id="grandfather"].unproven';
  openWholePage({ family: familyWithPerson('father', { parentageProof: Proof.PROBABLE }), search });
  expect(controlsMatching(card)).toHaveLength(1);
  openWholePage({ family: familyWithPerson('father', { parentageProof: Proof.FAMILY }), search });
  expect(controlsMatching(card)).toHaveLength(0);
});

test.each([
  { proof: Proof.CERTIFICATE, title: treeCopy.mixedProof },
  { proof: Proof.DOCUMENT, title: treeCopy.proofFamily },
  { proof: Proof.FAMILY, title: treeCopy.proofFamily },
  { proof: Proof.INDEXED, title: treeCopy.proofIndexed },
  { proof: Proof.ORIGINAL, title: treeCopy.mixedProof },
])('tells how $proof proves a person whose dates the family told', ({ proof, title }) => {
  expect(dotTitle({ birthProof: Proof.FAMILY, proof })).toBe(title);
});

test.each([
  { proof: Proof.CERTIFICATE, title: treeCopy.proofCertificate },
  { proof: Proof.BOOK, title: treeCopy.proofBook },
  { proof: Proof.ORIGINAL, title: treeCopy.proofOriginal },
  { proof: Proof.PROBABLE, title: treeCopy.proofProbable },
])('tells that $proof proves the dates too', ({ proof, title }) => {
  expect(dotTitle({ birthProof: proof, deathProof: proof, proof })).toBe(title);
  expect(dotTitle({ proof, shortBirth: '', shortDeath: '' })).toBe(title);
});

test.each([{ view: 'canopy' }, { view: 'lines' }])('blooms on a birthday in $view', ({ view }) => {
  openWholePage({
    family: familyWithPerson('child', { shortBirth: 'n. 04/03/2001' }),
    search: `?view=${view}`,
  });
  expect(controlMatching('[data-id="child"] svg')).toBeDefined();
});

test('draws each person of the lines as a point', () => {
  openWholePage({
    family: familyWithPerson('grandmother', { isDeceased: true }),
    search: '?view=lines&reach=complete',
  });
  expect(controlMatching('.point[data-id="grandmother"]').textContent).toContain('Helena');
  expect(controlMatching('.start-person[data-id="child"]').textContent).toContain('Ana');
});
