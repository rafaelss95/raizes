import { expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { familyProblems } from '#source/checks/family-rules';
import { Proof } from '#source/client/family/family-types';
import { familyWith } from '#tests/support/linked-family';

const place = { isProbable: true, label: 'Home', place: 'Porto' };

function problemsWith(child: Partial<Person>): ReadonlyArray<string> {
  return familyProblems(familyWith({ child }));
}

test('refuses probable parents and places without a reason, and names nobody', () => {
  expect(problemsWith({ parentageProof: Proof.PROBABLE, places: [place] })).toStrictEqual([
    'Person 1 of the family data has probable parents without a reason',
    'Person 1 of the family data has a probable place without a reason',
  ]);
});

test('refuses a confirmed parent who is not a parent', () => {
  expect(problemsWith({ familyParent: 'aunt' })).toStrictEqual([
    'Person 1 of the family data has a family parent who is no parent',
  ]);
  expect(problemsWith({ familyParent: 'mother' })).toStrictEqual([]);
});

test('refuses a text that names a person who is not in the tree', () => {
  expect(problemsWith({ sources: ['{person:nobody}'] })).toStrictEqual([
    'The family data names a person who is not in the tree',
  ]);
  expect(problemsWith({ sources: ['{person:child}'] })).toStrictEqual([]);
});

test('refuses a probable sibling without a reason', () => {
  const siblingProof = Proof.PROBABLE;
  expect(problemsWith({ siblingProof })).toStrictEqual([
    'Person 1 of the family data has a probable sibling without a reason',
  ]);
  const notes = ['O parentesco com Eva é provável. Só um indício.'];
  expect(problemsWith({ notes, siblingProof })).toStrictEqual([]);
});

test('takes what tells its reason', () => {
  const notes = ['Os pais são prováveis. Só um indício.'];
  const places = [{ ...place, reason: 'Só um indício.' }];
  expect(problemsWith({ notes, parentageProof: Proof.PROBABLE, places })).toStrictEqual([]);
  expect(problemsWith({})).toStrictEqual([]);
});
