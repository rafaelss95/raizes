import type { JsonRecord } from '#source/infrastructure/json-values';
import { ChangeKind, Relation } from '#source/client/tree-changes/change-types';
import { addedPerson, addition, editOf, newBirth } from '#tests/support/tree-entries';

export const ADDED_DOCUMENT_ID = 'added-0000000a';
const jpegBytes = [255, 216, 255, 224];
const firstLine = { firstLine: 0, lastLine: 0, passage: 0 };
const secondLine = { firstLine: 1, lastLine: 1, passage: 0 };
export const jpegPicture = new Uint8Array(jpegBytes);
export const writtenDocument = {
  address: 'https://example.test/record',
  id: ADDED_DOCUMENT_ID,
  isReserved: false,
  kind: 'Baptism',
  location: 'Shelf',
  modernText: 'Nico was baptized. The godmother was Rita [?1].',
  ownerIds: [addedPerson.id],
  passages: [
    {
      box: [100, 100, 900, 300],
      lines: [
        { box: [100, 100, 150, 900, 120, 170], text: 'baptized Nico son of [Gil La-|grandfather]' },
        {
          box: [100, 160, 210, 900, 180, 230],
          names: [{ end: 300, personId: 'grandfather', start: 100 }],
          text: '[go|grandfather] born in 1931, godmother Rita [?1]',
        },
      ],
      sheet: 0,
    },
  ],
  people: [addedPerson.id, 'grandfather'],
  record: {
    facts: [
      { date: '1931', kind: 'baptism', of: '1', place: { name: 'Island' }, places: [firstLine] },
    ],
    people: [
      {
        age: 'newborn',
        birthplace: { name: 'Island' },
        id: '1',
        isDeceased: true,
        maritalStatus: 'single',
        match: { personId: addedPerson.id },
        name: 'Nico',
        occupation: 'none',
        places: [firstLine],
        residence: { name: 'Island' },
        role: 'baptized',
      },
      {
        id: '2',
        match: { isProbable: true, personId: 'grandfather', reason: 'Same name' },
        name: 'Gil Lago',
        of: '1',
        places: [{ ...firstLine, lastLine: 1 }],
        role: 'father',
      },
      { id: '3', name: 'Rita [?1]', places: [secondLine], role: 'godmother' },
    ],
  },
  sheets: [{ height: 1400, width: 1000 }],
  title: 'Baptism of Nico',
  year: '1931',
};
export const childChange = {
  change: addition(Relation.CHILD, { otherParentId: 'grandmother' }),
  isDoubtful: false,
  quote: 'son of Gil Lago',
};
export const birthChange = {
  change: editOf(addedPerson.id, { facts: {} }, { facts: { birth: newBirth } }),
  isDoubtful: false,
  quote: 'born in 1931',
};
export const godparentsChange = {
  change: editOf(
    addedPerson.id,
    { facts: {}, godparents: [] },
    { facts: {}, godparents: [{ personId: 'aunt' }] },
  ),
  isDoubtful: false,
  quote: 'godmother Rita',
};
const fatherChange = {
  change: {
    kind: ChangeKind.EDIT,
    people: [
      {
        base: { facts: {} },
        notes: { added: ['Friend of Rita [?1]'], edited: [], removed: [] },
        personId: 'grandfather',
        values: { facts: {} },
      },
    ],
  },
  quote: 'godmother Rita',
};

export function proposalText(changes: JsonRecord = {}): string {
  return JSON.stringify({
    changes: [childChange, birthChange, fatherChange],
    document: writtenDocument,
    doubts: [{ id: '1', question: 'What is the surname of the godmother?' }],
    pictures: [`data:image/jpeg;base64,${btoa(String.fromCodePoint(...jpegBytes))}`],
    version: 1,
    ...changes,
  });
}
