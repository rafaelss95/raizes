import { beforeEach, expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { viewState } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { LinkLevel } from '#source/client/family/link-level';
import { isUnproven, pathLevel } from '#source/client/family/path-level';
import { familyWith } from '#tests/support/linked-family';

const proven = { proof: Proof.ORIGINAL };

function showFamily(changes: Readonly<Record<string, Partial<Person>>> = {}): void {
  setFamily(familyWith({ child: proven, father: proven, half: proven, ...changes }));
}

beforeEach(() => {
  viewState.rootId = 'child';
  showFamily();
});

test('takes the weakest link on the way to the start person', () => {
  expect(pathLevel('child')).toBe(LinkLevel.DOCUMENT);
  expect(pathLevel('grandfather')).toBe(LinkLevel.DOCUMENT);
  showFamily({ child: { proof: Proof.FAMILY } });
  expect(pathLevel('grandfather')).toBe(LinkLevel.FAMILY);
  showFamily({ child: { proof: Proof.FAMILY }, father: { proof: Proof.PROBABLE } });
  expect(pathLevel('grandfather')).toBe(LinkLevel.PROBABLE);
  expect(pathLevel('father')).toBe(LinkLevel.FAMILY);
});

test('leaves out of doubt who has only unproven parents above', () => {
  showFamily({ father: { proof: Proof.PROBABLE } });
  expect(isUnproven('father')).toBe(false);
  expect(isUnproven('grandfather')).toBe(true);
  expect(isUnproven('grandmother')).toBe(true);
});

test('goes down to the relatives of an ancestor', () => {
  showFamily({ half: { proof: Proof.PROBABLE } });
  expect(pathLevel('half')).toBe(LinkLevel.PROBABLE);
});

test('gives who married into the family the level of the partner', () => {
  expect(pathLevel('stepmother')).toBe(LinkLevel.DOCUMENT);
  showFamily({ child: { proof: Proof.FAMILY } });
  expect(pathLevel('stepmother')).toBe(LinkLevel.FAMILY);
});

test.each([
  [Proof.PROBABLE, LinkLevel.PROBABLE],
  [Proof.FAMILY, LinkLevel.FAMILY],
])('reads the %s link to a sibling without parents in the tree', (siblingProof, level) => {
  showFamily({ aunt: { siblingProof } });
  expect(pathLevel('aunt')).toBe(level);
});

test('reads a sibling that only the other one lists, by the weaker proof', () => {
  showFamily({ aunt: { siblingProof: Proof.FAMILY }, mother: { siblings: [] } });
  expect(pathLevel('aunt')).toBe(LinkLevel.FAMILY);
  showFamily({ aunt: { siblingProof: Proof.ORIGINAL }, mother: { siblingProof: Proof.FAMILY } });
  expect(pathLevel('aunt')).toBe(LinkLevel.FAMILY);
});

test('tells a guest no level of a sibling whose proof is closed', () => {
  setFamily({ ...familyWith({ aunt: { isDeceased: true } }), isGuest: true });
  expect(pathLevel('aunt')).toBeNull();
});

test('starts again when the start person changes', () => {
  showFamily({ father: { proof: Proof.PROBABLE } });
  expect(pathLevel('grandfather')).toBe(LinkLevel.PROBABLE);
  viewState.rootId = 'grandfather';
  expect(pathLevel('grandfather')).toBe(LinkLevel.DOCUMENT);
  expect(pathLevel('child')).toBe(LinkLevel.PROBABLE);
});
