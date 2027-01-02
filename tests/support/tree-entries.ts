import type {
  AddedPerson,
  Addition,
  Edit,
  FactValue,
  PersonValues,
  TreeEntry,
} from '#source/client/tree-changes/change-types';
import { Proof, Sex } from '#source/client/family/family-types';
import { ChangeKind, Relation } from '#source/client/tree-changes/change-types';

export const addedPerson: AddedPerson = {
  facts: {},
  id: 'added-00000001',
  isDeceased: false,
  name: 'Nico Lago',
  notes: [],
  parentageProof: Proof.FAMILY,
  sex: Sex.MALE,
};
const oldBirth: FactValue = { card: 'n. 01/02/1930', place: '', proof: null, text: '' };
export const newBirth: FactValue = {
  card: 'n. 1931',
  place: 'Ilha, Brasil',
  proof: Proof.CERTIFICATE,
  text: '1931, Ilha',
};

export function addition(relation: Relation, changes: Partial<Addition> = {}): Addition {
  return {
    isCouple: false,
    kind: ChangeKind.ADDITION,
    otherParentId: null,
    person: addedPerson,
    relation,
    relativeId: 'grandfather',
    ...changes,
  };
}

export function editOf(personId: string, base: PersonValues, values: PersonValues): Edit {
  const notes = { added: [], edited: [], removed: [] };
  return { kind: ChangeKind.EDIT, people: [{ base, notes, personId, values }] };
}

export function entryOf(
  order: number,
  change: TreeEntry['change'],
  changes: Partial<TreeEntry> = {},
): TreeEntry {
  return {
    authorId: null,
    change,
    createdAt: `2026-03-0${String(order)}T12:00:00.000Z`,
    email: 'owner@example.test',
    id: `0000000${String(order)}`,
    isOwn: false,
    suggestedBy: '',
    suggestedByEmail: '',
    suggestionId: '',
    ...changes,
  };
}

export const birthEdit = editOf(
  'grandfather',
  { facts: { birth: oldBirth } },
  { facts: { birth: newBirth } },
);
export const childAddition = addition(Relation.CHILD, { otherParentId: 'grandmother' });
export const correctionEntry = {
  base: 'Old words',
  documentId: 'letter',
  kind: ChangeKind.TEXT,
  part: 'summary',
  text: 'New words',
  title: 'Letter',
};
