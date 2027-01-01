import { beforeEach, expect, test } from 'vitest';
import { setFamily } from '#source/client/family/family-store';
import { compareKinGroups, kinGroupOf, kinGroupValue } from '#source/client/family/kin-groups';
import { kinGroupText } from '#source/client/texts/kin-group-texts';
import { kinshipCopy } from '#source/client/texts/kinship-texts';
import { wideFamily } from '#tests/support/wide-family';

beforeEach(() => {
  setFamily(wideFamily);
});

test.each([
  ['line-1', 'self', 'Você'],
  ['line-2', 'ancestors-1', 'Pais'],
  ['line-9', 'ancestors-3', 'Bisavós'],
  ['brother', 'siblings', 'Irmãos'],
  ['aunt', 'aunts-1', 'Tios'],
  ['oldest-aunt', 'aunts-4', 'Tios-trisavós (3ºs)'],
  ['nephew', 'nephews-1', 'Sobrinhos'],
  ['second-cousin', 'cousins', 'Primos'],
  ['first-child', 'descendants-1', 'Filhos'],
  ['spouse', 'partners', 'Cônjuge'],
])('puts %s in the group %s', (id, value, text) => {
  const group = kinGroupOf('line-1', id);
  expect(kinGroupValue(group)).toBe(value);
  expect(kinGroupText(group, true)).toBe(text);
});

test('keeps who has no blood in common in one group', () => {
  const group = kinGroupOf('spouse', 'aunt');
  expect(kinGroupValue(group)).toBe('by-marriage');
});

test('names the person of the base to who is somebody else', () => {
  const text = kinGroupText(kinGroupOf('line-1', 'line-1'), false);
  expect(text.toLowerCase()).toBe(kinshipCopy.root.toLowerCase());
});

test('sorts the closest relatives first', () => {
  const groups = ['cousin', 'line-4', 'brother', 'line-2', 'spouse', 'line-1'].map((id) =>
    kinGroupOf('line-1', id),
  );
  expect(groups.toSorted(compareKinGroups).map((group) => kinGroupValue(group))).toStrictEqual([
    'self',
    'partners',
    'ancestors-1',
    'siblings',
    'ancestors-2',
    'cousins',
  ]);
});
