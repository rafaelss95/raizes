import { expect, test } from 'vitest';
import { Relation } from '#source/client/tree-changes/change-types';
import { treeChangeOrNull, treeEntryOrNull } from '#source/client/tree-changes/read-change';
import { addition, birthEdit, childAddition, entryOf } from '#tests/support/tree-entries';

const edited = birthEdit.people;

test.each([childAddition, birthEdit, addition(Relation.SPOUSE)])(
  'reads back a change of the kind $kind',
  (change) => {
    expect(treeChangeOrNull(structuredClone(change))).toStrictEqual(change);
  },
);

test.each([
  null,
  {},
  { kind: 'undo' },
  { kind: 'edit' },
  { kind: 'edit', people: [] },
  { kind: 'edit', people: [...edited, {}] },
  { kind: 'edit', people: [edited, edited, edited, edited, edited].flat() },
  { kind: 'hypothesis' },
  { ...childAddition, relation: 'cousin' },
  { ...childAddition, relativeId: '' },
  { ...childAddition, person: { ...childAddition.person, id: 'father' } },
  { ...childAddition, person: { ...childAddition.person, name: ' ' } },
])('refuses the change %j', (change) => {
  expect(treeChangeOrNull(change)).toBeNull();
});

test('refuses an entry without a proper id', () => {
  const entry = entryOf(1, birthEdit);
  expect(treeEntryOrNull(entry)).toStrictEqual(entry);
  expect(treeEntryOrNull({ ...entry, id: '../other' })).toBeNull();
});
