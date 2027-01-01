import { expect, test } from 'vitest';
import type { Family, Person } from '#source/client/family/family-types';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { commonAncestry, KinLine, kinLineOf } from '#source/client/family/kin-couples';
import { familyOfCousins } from '#tests/support/shared-ancestors';

function cousinsWith(changes: Readonly<Record<string, Partial<Person>>>): Family {
  const family = familyOfCousins();
  const people = family.people.map((person) => ({ ...person, ...changes[person.id] }));
  return { ...family, people };
}

test('finds the grandparents that a couple of cousins shares', () => {
  setFamily(familyOfCousins());
  expect(commonAncestry('father', 'mother')).toStrictEqual({
    ancestorIds: ['elder', 'elder-wife'],
    degree: 1,
    firstDepth: 2,
    secondDepth: 2,
  });
});

test('says nothing of a couple without a common ancestor, nor of a parent and a child', () => {
  setFamily(familyOfCousins());
  expect(commonAncestry('first-brother', 'first-wife')).toBeNull();
  expect(commonAncestry('father', 'elder')).toBeNull();
  expect(kinLineOf('first-brother', 'first-wife')).toBe(KinLine.NONE);
});

test('draws a probable line past a probable link', () => {
  const proven = { parentageProof: Proof.CERTIFICATE };
  const links = { father: proven, 'first-brother': proven, mother: proven };
  setFamily(cousinsWith({ ...links, 'second-brother': proven }));
  expect(kinLineOf('father', 'mother')).toBe(KinLine.CONFIRMED);
  setFamily(cousinsWith({ ...links, 'second-brother': { parentageProof: Proof.PROBABLE } }));
  expect(kinLineOf('father', 'mother')).toBe(KinLine.PROBABLE);
});

test('tells a guest only about a couple who died', () => {
  const dead = { isDeceased: true };
  setFamily({ ...cousinsWith({ father: dead }), isGuest: true });
  expect(commonAncestry('father', 'mother')).toBeNull();
  setFamily({ ...cousinsWith({ father: dead, mother: dead }), isGuest: true });
  expect(commonAncestry('father', 'mother')?.degree).toBe(1);
});
