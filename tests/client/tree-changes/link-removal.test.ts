import { expect, test } from 'vitest';
import type { Family, Person } from '#source/client/family/family-types';
import type { LinkEnds } from '#source/client/tree-changes/change-types';
import { Evidence, Proof } from '#source/client/family/family-types';
import { guestFamily } from '#source/client/guest/guest-family';
import {
  RelativeKind,
  removableRelatives,
  removalOutcome,
  withLinkRemoval,
} from '#source/client/tree-changes/link-removal';
import { familyOfLines, marriedTo, probableParents } from '#tests/support/unlinked-family';

const lines = {
  brother: ['old-father', 'old-mother'],
  child: ['father', 'mother'],
  father: ['old-father', 'old-mother'],
  nephew: ['brother', 'sister-in-law'],
  'old-father': ['elder'],
};
const both: LinkEnds = { personId: 'father', relativeIds: ['old-father', 'old-mother'] };
const fatherOnly: LinkEnds = { personId: 'father', relativeIds: ['old-father'] };

function find(family: Family, id: string): Person | undefined {
  return family.people.find((person) => person.id === id);
}

function leavingFrom(family: Family, removal: LinkEnds): ReadonlyArray<string> {
  return removalOutcome(family, removal)
    .leaving.map(({ id }) => id)
    .toSorted();
}

test('takes out the parents, who is above them, and their other children with the spouses', () => {
  const family = familyOfLines(lines, { father: probableParents });
  expect(leavingFrom(family, both)).toStrictEqual([
    'brother',
    'elder',
    'nephew',
    'old-father',
    'old-mother',
    'sister-in-law',
  ]);
  const father = find(withLinkRemoval(family, both), 'father');
  expect(father?.notes).toStrictEqual(['Another note']);
  expect(father).not.toHaveProperty('father');
  expect(father).not.toHaveProperty('mother');
  expect(father).not.toHaveProperty('parentageProof');
});

test('keeps one parent, and the other only as the spouse, without the family of that one', () => {
  const family = familyOfLines(
    {
      child: lines.child,
      father: lines.father,
      'later-wife': [],
      'old-father': lines['old-father'],
    },
    { father: probableParents, 'old-father': marriedTo('old-mother', 'later-wife') },
  );
  const { leaving, staying } = removalOutcome(family, fatherOnly);
  expect(leaving.map(({ id }) => id).toSorted()).toStrictEqual(['elder', 'later-wife']);
  expect(staying.map(({ id }) => id)).toStrictEqual(['old-father']);
  const after = withLinkRemoval(family, fatherOnly);
  expect(find(after, 'father')).toMatchObject({
    mother: 'old-mother',
    parentageProof: Proof.PROBABLE,
  });
  expect(find(after, 'old-father')).toMatchObject({
    children: [],
    isCollateral: true,
    relationships: [{ partnerId: 'old-mother' }],
  });
  expect(find(after, 'old-father')).not.toHaveProperty('father');
});

test('keeps a couple who is above the start person by another line', () => {
  const family = familyOfLines(
    { ...lines, mother: ['old-father', 'old-mother'] },
    { father: probableParents, mother: probableParents },
  );
  expect(leavingFrom(family, both)).toStrictEqual([]);
  const once = withLinkRemoval(family, both);
  expect(leavingFrom(once, { ...both, personId: 'mother' })).toContain('elder');
});

test('takes out a relative at the side, with the spouse and the children', () => {
  const family = familyOfLines(lines, { brother: probableParents });
  expect(leavingFrom(family, { ...both, personId: 'brother' })).toStrictEqual([
    'brother',
    'nephew',
    'sister-in-law',
  ]);
});

test('keeps the child of a known parent with everyone below', () => {
  const family = familyOfLines(lines, {
    nephew: { ...marriedTo('niece'), ...probableParents, familyParent: 'brother' },
    'sister-in-law': marriedTo('brother'),
  });
  const removal = { personId: 'nephew', relativeIds: ['brother', 'sister-in-law'] };
  expect(removableRelatives(family, 'nephew')).toStrictEqual([
    { id: 'sister-in-law', kind: RelativeKind.MOTHER },
  ]);
  const after = withLinkRemoval(family, removal);
  expect(after.people).toHaveLength(family.people.length);
  expect(find(after, 'nephew')).toMatchObject({ father: 'brother', notes: ['Another note'] });
});

test('offers only the parent no document names', () => {
  const strongerParent = { evidence: Evidence.DOCUMENT, id: 'brother' };
  const family = familyOfLines(lines, {
    nephew: { ...marriedTo('niece'), ...probableParents, strongerParent },
    'sister-in-law': marriedTo('brother'),
  });
  expect(removableRelatives(family, 'nephew')).toStrictEqual([
    { id: 'sister-in-law', kind: RelativeKind.MOTHER },
  ]);
});

test('removes a probable link between siblings from both of them', () => {
  const family = familyOfLines(
    { child: lines.child, cousin: ['aunt'] },
    {
      aunt: { siblings: ['mother'] },
      mother: {
        notes: ['O parentesco com Name é provável. Só um indício.'],
        siblingProof: Proof.PROBABLE,
        siblings: ['aunt'],
      },
    },
  );
  const removal = { personId: 'aunt', relativeIds: ['mother'] };
  expect(removableRelatives(family, 'aunt')).toStrictEqual([
    { id: 'mother', kind: RelativeKind.SIBLING },
  ]);
  expect(leavingFrom(family, removal)).toStrictEqual(['aunt', 'cousin']);
  const mother = find(withLinkRemoval(family, removal), 'mother');
  expect(mother?.notes).toStrictEqual([]);
  expect(mother).not.toHaveProperty('siblings');
});

test('leaves the family alone when the link has a proof, or does not exist', () => {
  const family = familyOfLines(lines);
  expect(withLinkRemoval(family, both)).toBe(family);
  expect(withLinkRemoval(family, { ...both, personId: 'nobody' })).toBe(family);
});

test('hides from a guest who left', () => {
  const family = familyOfLines(lines, { father: probableParents });
  const text = JSON.stringify(guestFamily(withLinkRemoval(family, both)));
  expect(text).toContain('Name of mother');
  expect(text).not.toContain('old-father');
  expect(text).not.toContain('Name of elder');
});
