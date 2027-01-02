import { expect, test } from 'vitest';
import { personOf, setFamily } from '#source/client/family/family-store';
import { Proof, Sex } from '#source/client/family/family-types';
import { treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { Relation } from '#source/client/tree-changes/change-types';
import { readRelativeForm } from '#source/client/tree-changes/relative-form';
import { sampleFamily } from '#tests/support/sample-family';

const TODAY = new Date('2026-12-30T12:00:00Z');
const likely = { 'edit-doubt-reason': '', 'edit-parentage': Proof.PROBABLE };

function readOf(written: Readonly<Record<string, string>>): ReturnType<typeof readRelativeForm> {
  setFamily(sampleFamily);
  const form = new Map(
    Object.entries({ 'edit-added-id': 'added-1', 'edit-name': ' Ana Sol ', ...written }),
  );
  return readRelativeForm(form, { person: personOf('father'), suggestion: null }, TODAY);
}

test('leaves the proof and the other parent of a partner out', () => {
  const { change } = readOf({
    ...likely,
    'edit-couple': 'on',
    'edit-other-parent': 'mother',
    'edit-relation': Relation.SPOUSE,
    'edit-sex': Sex.FEMALE,
  });
  expect(change).toMatchObject({
    isCouple: false,
    otherParentId: null,
    person: {
      id: 'added-1',
      isDeceased: false,
      name: 'Ana Sol',
      parentageProof: null,
      sex: Sex.FEMALE,
    },
  });
});

test('asks for the reason of a probable parent', () =>
  expect(readOf({ ...likely, 'edit-relation': Relation.CHILD })).toStrictEqual({
    change: null,
    field: 'edit-doubt-reason',
    problem: treeChangesTexts.doubtReasonMissing,
  }));

test('takes the sex of a parent from the relation', () => {
  const { change } = readOf({ 'edit-relation': Relation.FATHER, 'edit-sex': Sex.FEMALE });
  expect(change).toMatchObject({ person: { sex: null } });
});
