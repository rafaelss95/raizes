import { beforeEach, expect, test } from 'vitest';
import type { Family, Person } from '#source/client/family/family-types';
import { setViewer } from '#source/client/app/viewer';
import { DocumentAccess } from '#source/client/family/document-access';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { lineageOf } from '#source/client/scenes/lineage/lineage-steps';
import { ancestorIds, changedPerson, writtenFamily } from '#tests/support/written-family';

const lineIds = ['line-0', 'line-1', 'line-2', 'line-3', 'line-4'];

function lineFamily(): Family {
  const family = writtenFamily();
  const person = family.people.find(({ id }) => id === 'grandfather');
  if (person == null) {
    throw new TypeError('The family has no grandfather.');
  }
  const people = lineIds.flatMap((id, index): ReadonlyArray<Person> => {
    const father = lineIds[index + 1];
    return [{ ...person, ...(father != null && { father }), id }];
  });
  return { ...family, people };
}

function stepIds(startId = 'child'): ReadonlyArray<string> {
  return lineageOf(startId).steps.map(({ id }) => id);
}

beforeEach(() => setViewer(null));

test('tells the nearest written ancestors when no line has enough', () => {
  setFamily(writtenFamily());
  expect(stepIds()).toStrictEqual(ancestorIds);
  expect(lineageOf('child').isLine).toBe(false);
});

test('follows one line from child to parent when it has enough names', () => {
  setFamily(lineFamily());
  const { isLine, steps } = lineageOf('line-0');
  expect(isLine).toBe(true);
  expect(steps.map(({ childId, depth, id }) => `${String(depth)} ${childId} ${id}`)).toStrictEqual([
    '1 line-0 line-1',
    '2 line-1 line-2',
    '3 line-2 line-3',
    '4 line-3 line-4',
  ]);
});

test('has no story with a single written name', () => {
  setFamily(writtenFamily(['father']));
  expect(stepIds()).toStrictEqual([]);
});

test('stops where a parent is only probable', () => {
  const family = writtenFamily();
  setFamily(changedPerson(family, 'father', { parentageProof: Proof.PROBABLE }));
  expect(stepIds()).toStrictEqual(['father', 'mother']);
});

test('leaves out the names of a document that the person cannot open', () => {
  const family = writtenFamily();
  const documents = family.documents.map((document) => ({
    ...document,
    access: DocumentAccess.LOCKED,
  }));
  setFamily({ ...family, documents });
  expect(stepIds()).toStrictEqual([]);
});
