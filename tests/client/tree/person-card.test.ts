import { expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { Proof } from '#source/client/family/family-types';
import { cardCopy } from '#source/client/texts/card-texts';
import { treeCopy } from '#source/client/texts/tree-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlLike, markedControls } from '#tests/client/controls/fakes/controls-page';
import { familyWithPerson } from '#tests/support/scene-family';
import { twinFamily } from '#tests/support/twin-family';

function dotTitle(changes: Partial<Person>): string {
  openWholePage({ family: familyWithPerson('grandfather', changes) });
  return (
    controlLike({ inside: { data: { id: 'grandfather' } }, part: 'fact-dot' }).getAttribute(
      'title',
    ) ?? ''
  );
}

test('writes the name, the years and the kinship on a card', () => {
  openWholePage();
  const card = controlLike({ data: { id: 'grandfather' }, inside: 'world' });
  expect(card.textContent).toContain('Lago');
  expect(card.textContent).toContain('1930');
  expect(card.getAttribute('aria-label')).toContain('Gil Lago Filho');
  openWholePage({ search: '?start=father' });
  expect(controlLike({ data: { id: 'father' }, inside: 'world' }).textContent).toContain(
    treeCopy.shortRoot,
  );
});

test.each(['canopy', 'lines'])('says that no record tells a surname in %s', (view) => {
  const search = `?view=${view}&reach=complete`;
  openWholePage({ family: familyWithPerson('grandfather', { name: 'Gil' }), search });
  const card = { data: { id: 'grandfather' }, inside: 'world' };
  expect(controlLike(card).textContent).toContain(cardCopy.missingSurname);
  openWholePage({ search });
  expect(controlLike(card).textContent).not.toContain(cardCopy.missingSurname);
});

test.each(['canopy', 'lines'])('gives a dashed edge past a probable link in %s', (view) => {
  const search = `?view=${view}&confirmation=document,family,very-probable,probable`;
  const card = { data: { id: 'grandfather' }, inside: 'world' };
  openWholePage({ family: familyWithPerson('father', { parentageProof: Proof.PROBABLE }), search });
  expect(markedControls('unproven', card)).toHaveLength(1);
  expect(controlLike(card).dataset.level).toBe('probable');
  openWholePage({ family: familyWithPerson('father', { parentageProof: Proof.FAMILY }), search });
  expect(markedControls('unproven', card)).toHaveLength(0);
  expect(controlLike(card).dataset.level).toBe('family');
});

test.each([
  { proof: Proof.CERTIFICATE, title: treeCopy.mixedProof },
  { proof: Proof.DOCUMENT, title: treeCopy.proofFamily },
  { proof: Proof.FAMILY, title: treeCopy.proofFamily },
  { proof: Proof.INDEXED, title: treeCopy.proofIndexed },
  { proof: Proof.ORIGINAL, title: treeCopy.mixedProof },
])('tells how $proof proves a person whose dates the family told', ({ proof, title }) =>
  expect(dotTitle({ birthProof: Proof.FAMILY, proof })).toBe(title),
);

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
  expect(controlLike({ inside: { data: { id: 'child' } }, tag: 'svg' })).toBeDefined();
});

test('draws each person of the lines as a point', () => {
  openWholePage({
    family: familyWithPerson('grandmother', { isDeceased: true }),
    search: '?view=lines&reach=complete',
  });
  const [point] = markedControls('point', { data: { id: 'grandmother' } });
  const [start] = markedControls('start-person', { data: { id: 'child' } });
  expect(point?.textContent).toContain('Helena');
  expect(start?.textContent).toContain('Ana');
});

test.each(['canopy', 'lines'])('says who is a twin in %s', (view) => {
  openWholePage({ family: twinFamily(), search: `?view=${view}` });
  const card = controlLike({ data: { id: 'child' }, inside: 'world' });
  expect(card.textContent).toContain('gêmea');
  expect(card.getAttribute('aria-label')).toContain('gêmea');
});
