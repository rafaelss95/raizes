import { beforeEach, expect, test, vi } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { viewState } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { LinkLevel } from '#source/client/family/link-level';
import { isUnproven, pathLevel } from '#source/client/family/path-level';
import { familyWith } from '#tests/support/linked-family';
import { formerSpouseOf, spouseOf } from '#tests/support/relationships';

const proven = { proof: Proof.ORIGINAL };
const unproven = { proof: Proof.PROBABLE };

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

test('keeps by document the parent that a child proves', () => {
  showFamily({ stepmother: { proof: Proof.FAMILY } });
  expect(pathLevel('stepmother')).toBe(LinkLevel.DOCUMENT);
});

test('gives who married into the family the level of the partner', () => {
  showFamily({ stepmother: proven });
  expect(pathLevel('stepmother')).toBe(LinkLevel.DOCUMENT);
  showFamily({ child: { proof: Proof.FAMILY }, stepmother: proven });
  expect(pathLevel('stepmother')).toBe(LinkLevel.FAMILY);
});

test('takes the proof of the marriage when it is weaker than the partner', () => {
  showFamily({
    half: unproven,
    stepmother: { marriageProof: Proof.FAMILY, proof: Proof.ORIGINAL },
  });
  expect(pathLevel('stepmother')).toBe(LinkLevel.FAMILY);
  showFamily({
    half: unproven,
    stepmother: { marriageProof: Proof.ORIGINAL, proof: Proof.FAMILY },
  });
  expect(pathLevel('stepmother')).toBe(LinkLevel.DOCUMENT);
});

test.each([Proof.FAMILY, Proof.PROBABLE])(
  'takes a union without a record as told by the family, from the %s proof of the partner',
  (proof) => {
    showFamily({ half: unproven, stepmother: { proof } });
    expect(pathLevel('stepmother')).toBe(LinkLevel.FAMILY);
  },
);

test('leaves out the proof of a marriage that may be another one', () => {
  const relationships = [formerSpouseOf('aunt'), spouseOf('father')];
  const stepmother = { marriageProof: Proof.ORIGINAL, proof: Proof.FAMILY, relationships };
  showFamily({ half: unproven, stepmother });
  expect(pathLevel('stepmother')).toBe(LinkLevel.FAMILY);
});

test('reads the marriage that only the partner tells, when it is the only one', () => {
  const told = { marriageProof: Proof.ORIGINAL };
  const aunt = { ...told, siblingProof: Proof.ORIGINAL };
  showFamily({ aunt, companion: { proof: Proof.FAMILY } });
  expect(pathLevel('companion')).toBe(LinkLevel.DOCUMENT);
  showFamily({
    father: { ...proven, ...told },
    half: unproven,
    stepmother: { proof: Proof.FAMILY },
  });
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

test('reads the proofs of the family once, whoever the start person is', () => {
  const read = vi.fn<() => void>();
  const { people, ...others } = familyWith({});
  const watched = people.map((person) => ({
    ...person,
    get proof(): Proof {
      read();
      return person.proof;
    },
  }));
  setFamily({ ...others, people: watched });
  const levels = people.map(({ id }) => pathLevel(id));
  expect(read.mock.calls).not.toStrictEqual([]);
  read.mockClear();
  viewState.rootId = 'grandfather';
  expect(people.map(({ id }) => pathLevel(id))).toHaveLength(levels.length);
  expect(read).not.toHaveBeenCalled();
});
