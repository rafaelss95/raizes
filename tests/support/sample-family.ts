import type { Family, Person } from '#source/client/family/family-types';
import { FamilySide, Proof, Sex } from '#source/client/family/family-types';

function person(id: string, name: string, changes: Partial<Person> = {}): Person {
  return {
    children: [],
    generation: 1,
    id,
    links: [],
    name,
    notes: [],
    proof: Proof.FAMILY,
    shortBirth: '',
    spouses: [],
    ...changes,
  };
}

const samplePeople = [
  person('child', 'Ana Clara do Bosque Lago', {
    father: 'father',
    mother: 'mother',
    sex: Sex.FEMALE,
    shortBirth: 'n. 02/03/2001',
  }),
  person('father', 'Beto Lago', {
    children: ['child', 'half'],
    father: 'grandfather',
    formerSpouses: ['mother'],
    generation: 2,
    mother: 'grandmother',
    sex: Sex.MALE,
    spouses: ['mother', 'stepmother'],
  }),
  person('mother', 'Clara do Bosque', {
    children: ['child'],
    generation: 2,
    sex: Sex.FEMALE,
    siblings: ['aunt'],
    spouses: ['father'],
  }),
  person('stepmother', 'Dora Vale', { children: ['half'], sex: Sex.FEMALE, spouses: ['father'] }),
  person('half', 'Caio Vale Lago', { father: 'father', mother: 'stepmother', sex: Sex.MALE }),
  person('aunt', 'Eva do Bosque', { partner: 'companion', sex: Sex.FEMALE, siblings: ['mother'] }),
  person('companion', 'Fabio Serra', { sex: Sex.MALE }),
  person('grandfather', 'Gil Lago Filho', {
    children: ['father'],
    generation: 3,
    isDeceased: true,
    sex: Sex.MALE,
    shortBirth: 'n. 01/02/1930',
    shortDeath: '03/04/1999',
    spouses: ['grandmother'],
  }),
  person('grandmother', 'Helena Serra Lago', {
    children: ['father'],
    generation: 3,
    sex: Sex.FEMALE,
    spouses: ['grandfather'],
  }),
] as const;
export const sampleFamily: Family = {
  branches: [
    {
      basePeople: ['grandfather'],
      explanation: 'Beto side',
      id: 'lago',
      name: 'Lago',
      side: FamilySide.FATHER,
    },
    {
      basePeople: ['mother'],
      explanation: 'Clara side',
      id: 'bosque',
      name: 'Bosque',
      side: FamilySide.MOTHER,
    },
  ],
  brandLabel: 'Sample',
  description: 'Sample family',
  documents: [],
  hypotheses: [],
  indexedRecordYear: '1901',
  mapAreas: {},
  mapReferences: [],
  meetings: [],
  people: samplePeople,
  places: {},
  reviewerName: 'Ana',
  sourceGroups: [],
  sourceLinks: [],
  startPersonId: 'child',
  surnames: ['Bosque', 'Lago', 'Serra', 'Vale'],
  updateText: 'Sample',
};
