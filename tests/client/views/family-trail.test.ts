import { beforeEach, expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { countWithWord } from '#source/client/family/count-words';
import { setFamily } from '#source/client/family/family-store';
import { viewCopy } from '#source/client/texts/view-texts';
import { trailTo } from '#source/client/views/family-trail';
import { halfSiblingLabel, siblingGroup } from '#source/client/views/siblings';
import { partnerNote, unionText } from '#source/client/views/union-words';
import { sampleFamily } from '#tests/support/sample-family';

beforeEach(() => {
  setFamily(sampleFamily);
  setViewer(null);
  viewState.rootId = 'child';
});

test('counts people with the word that fits them', () => {
  expect(countWithWord(['child'], ...viewCopy.children)).toBe('1 filha');
  expect(countWithWord(['child', 'half'], ...viewCopy.children)).toBe('2 filhos');
});

test('finds the way from the start person to the person in focus', () => {
  expect(trailTo('child', 'companion')).toStrictEqual(['child', 'mother', 'aunt', 'companion']);
  expect(trailTo('child', 'child')).toStrictEqual(['child']);
});

test('puts the oldest sibling first and names only the half siblings', () => {
  expect(siblingGroup('half')).toStrictEqual(['child', 'half']);
  expect(halfSiblingLabel('child', 'half')).toBe('Meio-irmão');
  expect(halfSiblingLabel('mother', 'aunt')).toBe('');
});

test.each([
  ['aunt', 'companion', viewCopy.companionOf.feminine, 'com Eva'],
  ['mother', 'father', 'Foi casada com ', 'foi casado com Clara'],
  ['father', 'stepmother', 'Casado com ', 'casada com Beto'],
  ['grandfather', 'grandmother', 'Foi casado com ', 'casada com Gil'],
])('tells the union of %s with %s', (id, partnerId, text, note) => {
  expect(unionText(id, partnerId)).toBe(text);
  expect(partnerNote(id, partnerId)).toBe(note);
});
