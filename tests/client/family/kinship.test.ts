import { beforeEach, expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { branchesOf, branchName } from '#source/client/family/branches';
import { familySide, hasUnionEnded } from '#source/client/family/family-side';
import { personOf, setFamily } from '#source/client/family/family-store';
import { FamilySide } from '#source/client/family/family-types';
import { kinshipLabel, kinshipWithName } from '#source/client/family/kinship';
import { pathBetween } from '#source/client/family/kinship-path';
import { initials, nameWithSurname, shortPersonName, splitName } from '#source/client/family/names';
import { comparePeople, isPersonMatch } from '#source/client/family/people-list';
import { cardCopy } from '#source/client/texts/card-texts';
import { capitalized } from '#source/client/texts/joined-text';
import { kinshipCopy } from '#source/client/texts/kinship-texts';
import { sampleFamily } from '#tests/support/sample-family';
import { wideFamily } from '#tests/support/wide-family';

beforeEach(() => {
  setFamily(sampleFamily);
  setViewer(null);
  viewState.rootId = 'child';
});

test.each([
  ['child', 'child', capitalized(kinshipCopy.root)],
  ['child', 'father', 'Pai'],
  ['child', 'grandmother', 'Avó'],
  ['grandfather', 'child', 'Neta'],
  ['child', 'half', 'Meio-irmão'],
  ['child', 'aunt', 'Tia'],
  ['aunt', 'child', 'Sobrinha'],
  ['child', 'stepmother', 'Madrasta'],
  ['child', 'companion', 'Companheiro da tia'],
  ['father', 'mother', 'Ex-cônjuge'],
  ['father', 'stepmother', 'Esposa'],
  ['aunt', 'companion', 'Companheiro'],
  ['stepmother', 'grandfather', 'Sogro'],
  ['grandfather', 'stepmother', 'Nora'],
  ['grandfather', 'mother', 'Ex-nora'],
  ['mother', 'grandfather', 'Ex-sogro'],
  ['stepmother', 'child', 'Enteada'],
  ['half', 'aunt', 'Irmã da ex-cônjuge do pai'],
])('names the kinship from %s to %s', (rootId, id, label) => {
  expect(kinshipLabel(rootId, id)).toBe(label);
});

test('names who makes the bridge in a kinship by marriage', () => {
  expect(kinshipWithName('child', 'companion')).toBe('Companheiro da tia Eva');
  expect(kinshipWithName('child', 'stepmother')).toBe('Madrasta');
});

test('speaks to the viewer', () => {
  setViewer('child');
  expect(kinshipLabel('child', 'child')).toBe('Você');
});

test('finds the way between two people', () => {
  expect(pathBetween('child', 'half').map((step) => step.id)).toStrictEqual([
    'child',
    'father',
    'half',
  ]);
  expect(pathBetween('child', 'companion').map((step) => step.id)).toStrictEqual([
    'child',
    'mother',
    'aunt',
    'companion',
  ]);
});

test('tells the side and the branches of a person', () => {
  expect(familySide('grandfather')).toBe(FamilySide.FATHER);
  expect(familySide('aunt')).toBe(FamilySide.MOTHER);
  expect(familySide('companion')).toBe(FamilySide.MOTHER);
  expect(familySide('child')).toBeNull();
  expect(branchesOf('child')).toStrictEqual(['lago', 'bosque']);
  expect(branchesOf('companion')).toBeNull();
  expect(branchName('lago')).toBe('Lago');
  expect(hasUnionEnded('grandfather', 'grandmother')).toBe(true);
});

test('sorts and searches the list of people', () => {
  const people = [personOf('half'), personOf('aunt'), personOf('child')];
  const names = people.toSorted(comparePeople).map(({ name }) => name);
  expect(names).toStrictEqual(people.map(({ name }) => name).toSorted());
  setViewer('half');
  expect(people.toSorted(comparePeople).at(0)?.id).toBe('half');
  setViewer(null);
  expect(isPersonMatch('companion', ' FÁBIO ')).toBe(true);
  expect(nameWithSurname('child')).toBe('Ana Clara Lago');
  expect(shortPersonName(personOf('grandfather'))).toBe('Gil Filho');
});

test('keeps the words of a person who is still to be confirmed', () => {
  const person = { ...personOf('aunt'), isPlaceholder: true, name: 'Filho 2 Lago (sem nome)' };
  expect(splitName(person)).toStrictEqual({ givenName: 'Filho 2', surname: 'Lago' });
  expect(shortPersonName(person)).toBe(`Filho 2${cardCopy.toConfirm}`);
  const unnumbered = { ...person, name: 'Desconhecido' };
  expect(splitName(unnumbered)).toStrictEqual({ givenName: 'Desconhecido', surname: '' });
});

test.each([
  ['Ana Clara do Bosque', 'AB'],
  ['Ana (Aninha)', 'A'],
  ['𠮷 Lago', '𠮷L'],
  ['', ''],
])('takes the initials of "%s"', (name, expected) => {
  expect(initials(name)).toBe(expected);
});

test.each([
  ['Caio Uchoa', 'C'],
  ['Caio de Uchoa', 'CD'],
  ['Caio Lago Uchoa', 'CL'],
  ['Caio Lago de Úrsula', 'CL'],
  ['Sara dos Santos', 'SD'],
])('avoids an awkward pair of letters in "%s"', (name, expected) => {
  expect(initials(name)).toBe(expected);
});

test.each([
  ['spouse', 'line-2', 'Sogro'],
  ['spouse', 'brother', 'Cunhado'],
  ['spouse', 'cousin', 'Primo da esposa'],
  ['line-1', 'spouse', capitalized(kinshipCopy.spouse.masculine)],
  ['brother', 'spouse', 'Cunhado'],
  ['line-2', 'spouse', 'Genro'],
  ['aunt', 'spouse', 'Marido da sobrinha'],
])('names who is family of %s by marriage: %s', (rootId, id, label) => {
  setFamily(wideFamily);
  expect(kinshipLabel(rootId, id)).toBe(label);
});

test('names who is a relative only of a relative, through that relative', () => {
  setFamily(wideFamily);
  const cousin = { ...personOf('cousin'), father: 'outsider' };
  const others = wideFamily.people.filter(({ id }) => id !== 'cousin');
  const stranger = { ...personOf('spouse'), relationships: [] };
  const outsider = { ...stranger, father: 'elder-outsider', id: 'outsider' };
  const elder = { ...stranger, id: 'elder-outsider' };
  setFamily({ ...wideFamily, people: [...others, cousin, outsider, elder] });
  expect(kinshipLabel('line-1', 'outsider')).toBe('Pai do primo');
  expect(kinshipLabel('line-1', 'elder-outsider')).toBe('Avô do primo');
  expect(kinshipWithName('line-1', 'outsider')).toBe('Pai do primo Fausto');
});
