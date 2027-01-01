import type { Family, Person } from '#source/client/family/family-types';
import { LifeFact, Proof, RelationshipKind, Sex } from '#source/client/family/family-types';
import { sampleFamily } from '#tests/support/sample-family';

const base = {
  children: [],
  generation: 1,
  links: [],
  notes: [],
  proof: Proof.CERTIFICATE,
  relationships: [],
  shortBirth: '',
} as const;
const people = [
  {
    ...base,
    birth: '03/04/1960, Porto/SP',
    father: 'father',
    id: 'viewer',
    mother: 'mother',
    name: 'Nina Lago',
    sex: Sex.FEMALE,
    shortBirth: 'n. 03/04/1960',
  },
  {
    ...base,
    birth: '05/06/1930, Porto/SP',
    children: ['viewer'],
    death: '07/08/1990',
    father: 'grandfather',
    id: 'father',
    isDeceased: true,
    marriage: '09/10/1955, Porto/SP',
    mother: 'grandmother',
    name: 'Rui Lago',
    places: [{ fact: LifeFact.BIRTH, label: 'Birth', place: 'Porto, SP, Brasil' }],
    relationships: [{ kind: RelationshipKind.SPOUSE, partnerId: 'mother' }],
    sex: Sex.MALE,
    shortBirth: 'n. 05/06/1930',
    shortDeath: '07/08/1990',
  },
  {
    ...base,
    children: ['viewer'],
    id: 'mother',
    name: 'Lia Serra',
    place: 'Porto/SP',
    relationships: [{ kind: RelationshipKind.SPOUSE, partnerId: 'father' }],
    sex: Sex.FEMALE,
  },
  {
    ...base,
    birth: '01/02/1900, Porto/SP',
    children: ['father'],
    death: '02/03/1985',
    id: 'grandfather',
    isDeceased: true,
    name: 'Davi Lago',
    relationships: [{ kind: RelationshipKind.SPOUSE, partnerId: 'grandmother' }],
    sex: Sex.MALE,
    shortBirth: 'n. 01/02/1900',
    shortDeath: '02/03/1985',
  },
  {
    ...base,
    children: ['father'],
    death: '04/05/1980',
    id: 'grandmother',
    isDeceased: true,
    name: 'Eva Vale',
    relationships: [{ kind: RelationshipKind.SPOUSE, partnerId: 'grandfather' }],
    sex: Sex.FEMALE,
    shortDeath: '04/05/1980',
  },
] as const satisfies ReadonlyArray<Person>;

export function recollectionFamily(
  changes: Readonly<Record<string, Partial<Person>>> = {},
): Family {
  return {
    ...sampleFamily,
    documents: [],
    hypotheses: [],
    meetings: [],
    people: people.map((person: Person) =>
      Object.assign(structuredClone(person), changes[person.id]),
    ),
    places: {
      port: {
        fromText: 'do Porto',
        inText: 'no Porto',
        name: 'Porto',
        position: [0, 0],
        state: 'SP',
      },
    },
    startPersonId: 'viewer',
  };
}
