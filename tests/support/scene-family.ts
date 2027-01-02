import type {
  Family,
  FamilyDocument,
  Person,
  IndexRecord,
} from '#source/client/family/family-types';
import { OriginKind } from '#source/client/family/family-types';
import { sampleFamily } from '#tests/support/sample-family';

const origins: Readonly<Record<string, Person['origin']>> = {
  child: { kind: OriginKind.HOME, placeId: 'harbor' },
  father: { kind: OriginKind.BIRTHPLACE, placeId: 'valley', year: '1970' },
  grandfather: { placeId: 'island' },
  grandmother: { placeId: 'valley' },
};
export const sampleIndexRecord: IndexRecord = {
  address: 'https://example.test/?a=1&b=2',
  id: 'record',
  kind: 'Index',
  location: 'Old shelf',
  ownerIds: ['grandfather'],
  people: ['grandfather'],
  title: 'A <b> title',
  year: '1930',
};
export const sampleDocument: FamilyDocument = {
  address: 'https://www.familysearch.org/sample',
  id: 'book',
  kind: 'Book',
  location: 'Sample shelf',
  modernText: 'Sample text',
  ownerIds: ['grandfather', 'grandmother'],
  passages: [
    {
      box: [100, 100, 900, 300],
      lines: [
        { box: [100, 100, 150, 900, 120, 170], text: 'First [Gil|grandfather] & line~' },
        { box: [100, 160, 210, 900, 180, 230], text: 'Second line' },
      ],
      sheet: 0,
    },
    {
      box: [50, 400, 850, 600],
      lines: [{ box: [50, 400, 450, 850, 400, 450], text: 'Vigario Sample' }],
      sheet: 1,
    },
  ],
  people: ['grandfather'],
  sheets: [
    { file: 'one.webp', height: 1400, offset: 0, page: [0, 0, 1000, 1400], spine: 0, width: 1000 },
    {
      file: 'two.webp',
      height: 1400,
      offset: 1000,
      page: [0, 0, 1000, 1400],
      spine: 0,
      width: 1000,
    },
  ],
  thumbnail: 'thumb.webp',
  title: 'Sample book',
  year: '1900',
};
export const sceneFamily: Family = {
  ...sampleFamily,
  documents: [sampleDocument],
  mapAreas: { shore: ['0,0 100,0 0,100'] },
  meetings: [{ father: 'father', mother: 'mother', placeId: 'harbor', year: '1999' }],
  people: sampleFamily.people.map((person) => withOrigin(person)),
  places: {
    harbor: { fromText: 'do Porto', inText: 'no Porto', name: 'Porto', position: [-10, -38] },
    island: { fromText: 'da Ilha', inText: 'na Ilha', name: 'Ilha', position: [38, -9] },
    shore: {
      area: 'shore',
      fromText: 'da Praia',
      inText: 'na Praia',
      name: 'Praia',
      position: [-9, -37],
    },
    valley: {
      fromText: 'do Vale',
      inText: 'no Vale',
      insideOf: 'shore',
      name: 'Vale',
      position: [-9.5, -37.5],
      state: 'Praia',
    },
  },
};
export const sceneReferences = [
  { name: 'Farol', position: [-9, -37], scale: 1 },
  { name: 'Longe', position: [70, 100], scale: 1 },
] as const;

export function familyWithPerson(id: string, changes: Partial<Person>): Family {
  const people = sceneFamily.people.map((person) =>
    person.id === id ? Object.assign(structuredClone(person), changes) : person,
  );
  return { ...sceneFamily, people };
}

function withOrigin(person: Person): Person {
  const origin = origins[person.id];
  return origin == null ? person : { ...person, origin };
}
