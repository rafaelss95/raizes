import { beforeEach, expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { branchesOf, branchName } from '#source/client/family/branches';
import { cardYears, shortCardYears } from '#source/client/family/card-dates';
import { familySide, hasUnionEnded } from '#source/client/family/family-side';
import { personOf, setFamily } from '#source/client/family/family-store';
import { FamilySide } from '#source/client/family/family-types';
import { kinshipLabel, kinshipWithName } from '#source/client/family/kinship';
import { pathBetween } from '#source/client/family/kinship-path';
import { nameWithSurname, shortPersonName } from '#source/client/family/names';
import { comparePeople, isPersonMatch } from '#source/client/family/people-list';
import { cardCopy } from '#source/client/texts/card-texts';
import { kinshipCopy } from '#source/client/texts/kinship-texts';
import { sampleFamily } from '#tests/support/sample-family';

beforeEach(() => {
  setFamily(sampleFamily);
  setViewer(null);
  viewState.rootId = 'child';
});

test.each([
  ['child', 'child', kinshipCopy.root],
  ['child', 'father', 'Pai'],
  ['child', 'grandmother', 'Avó'],
  ['grandfather', 'child', 'Neta'],
  ['child', 'half', 'Meio-irmão'],
  ['child', 'aunt', 'Tia'],
  ['aunt', 'child', 'Sobrinha'],
  ['child', 'stepmother', 'Madrasta'],
  ['child', 'companion', 'Companheiro da tia'],
  ['father', 'mother', 'Ex-cônjuge'],
  ['father', 'stepmother', 'Cônjuge'],
  ['aunt', 'companion', 'Companheiro'],
  ['stepmother', 'grandfather', 'Sogro'],
  ['grandfather', 'stepmother', 'Nora'],
  ['grandfather', 'mother', 'Ex-nora'],
  ['mother', 'grandfather', 'Ex-sogro'],
  ['stepmother', 'child', 'Enteada'],
  ['half', 'aunt', 'Irmã da ex-esposa do pai'],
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

test('writes the years of a card', () => {
  expect(cardYears(personOf('grandfather'))).toBe('1930 – 1999');
  expect(shortCardYears(personOf('grandfather'))).toBe('1930–1999');
  expect(cardYears(personOf('child'))).toBe('n. 02/03/2001');
  expect(shortCardYears(personOf('child'))).toBe('n. 2001');
  expect(cardYears(personOf('aunt'))).toBe(cardCopy.withoutDate);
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
  const [first] = people.toSorted(comparePeople);
  expect(first?.id).toBe('child');
  expect(isPersonMatch('companion', ' FÁBIO ')).toBe(true);
  expect(nameWithSurname('child')).toBe('Ana Clara Lago');
  expect(shortPersonName(personOf('grandfather'))).toBe('Gil Filho');
});
