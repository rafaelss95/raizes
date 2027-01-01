import { expect, test } from 'vitest';
import { ScaleLevel, SubjectKind } from '#source/client/family/family-types';
import { familyWithout } from '#source/client/family/family-without';
import { documentOfUpdate, updatePeople } from '#source/client/family/update-people';
import { sampleFamily } from '#tests/support/sample-family';

const CREATED_AT = '2030-02-01T12:00:00.000Z';
const subject = { id: CREATED_AT, kind: SubjectKind.LEVELS };
const family = {
  ...sampleFamily,
  levelChanges: [
    ['child', 'father'],
    ['child', 'mother'],
    ['father', 'grandfather'],
  ].map(([childId = '', parentId = '']) => ({
    after: ScaleLevel.CONFIRMED,
    before: ScaleLevel.PROBABLE,
    childId,
    createdAt: CREATED_AT,
    parentId,
  })),
};

test('takes a notice of levels to everyone whose level changed', () => {
  expect(updatePeople(family)(subject)).toStrictEqual(['child', 'father']);
  expect(updatePeople(family)({ ...subject, id: 'other' })).toStrictEqual([]);
  expect(updatePeople(sampleFamily)(subject)).toStrictEqual([]);
  expect(documentOfUpdate(subject)).toBeNull();
});

test('forgets the change of a link that left the tree', () => {
  const { levelChanges } = familyWithout(family, new Set(['grandfather']));
  expect(levelChanges?.map(({ parentId }) => parentId)).toStrictEqual(['father', 'mother']);
});
