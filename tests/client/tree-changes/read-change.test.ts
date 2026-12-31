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
  { kind: 'link', personId: 'father', reason: 'Told', relativeIds: [] },
  { kind: 'link', personId: 'father', reason: ' ', relativeIds: ['grandfather'] },
  { kind: 'link', personId: '', reason: 'Told', relativeIds: 'grandfather' },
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

test('reads the godparents, and leaves out one without a name', () => {
  const [edit] = edited;
  const godparents = [
    { isProbable: true, note: 'Uncle', personId: 'aunt' },
    { name: 'Rui' },
    { note: 'Nobody' },
  ];
  const change = { kind: 'edit', people: [{ ...edit, values: { facts: {}, godparents } }] };
  expect(treeChangeOrNull(change)).toMatchObject({
    people: [{ values: { godparents: godparents.slice(0, -1) } }],
  });
});

test('reads a removed link', () => {
  const change = {
    kind: 'link',
    personId: 'father',
    reason: 'Told',
    relativeIds: ['grandfather', 'grandmother'],
  };
  expect(treeChangeOrNull({ ...change, relativeIds: [...change.relativeIds, null] })).toStrictEqual(
    change,
  );
});
