import type { Family, Person } from '#source/client/family/family-types';
import { FamilySide, LifeFact, Proof, Sex } from '#source/client/family/family-types';
import { panelCopy } from '#source/client/texts/panel-texts';
import { spouseOf } from '#tests/support/relationships';
import { sampleFamily } from '#tests/support/sample-family';

const NORTH_PORT = 'Porto, Norte, Brasil';
const OLD_TOWN = 'Vila, Beira, Longe';

function ancestor(id: string, name: string, changes: Partial<Person> = {}): Person {
  return {
    children: [],
    generation: 4,
    id,
    isDeceased: true,
    links: [],
    name,
    notes: [],
    proof: Proof.CERTIFICATE,
    relationships: [],
    sex: Sex.MALE,
    shortBirth: '',
    ...changes,
  };
}

const people = [
  ancestor('founder', 'Abel Lago', {
    places: [{ fact: LifeFact.BIRTH, label: 'Naturalidade', place: OLD_TOWN }],
  }),
  ancestor('foundress', 'Alba Vale', {
    places: [{ fact: LifeFact.BIRTH, label: 'Naturalidade', place: OLD_TOWN }],
    sex: Sex.FEMALE,
  }),
  ancestor('traveler', 'Bruno Lago', {
    baptism: '20/03/1850, Vila',
    baptismProof: Proof.ORIGINAL,
    birth: '02/03/1850, Vila',
    birthProof: Proof.ORIGINAL,
    death: 'Antes de 05/06/1920, em Porto',
    details: [
      { label: 'Profissão em 1880', text: 'Lavrador (casamento).' },
      { label: 'Posto militar', text: 'Capitão (lista).' },
      { fact: LifeFact.LATER_MARRIAGE, label: panelCopy.laterMarriage, text: '01/02/1910' },
    ],
    father: 'founder',
    marriage: '10/04/1880, Porto',
    marriageProof: Proof.CERTIFICATE,
    mother: 'foundress',
    places: [
      { fact: LifeFact.BIRTH, label: 'Nascimento', place: OLD_TOWN },
      { fact: LifeFact.BAPTISM, label: 'Batismo', place: OLD_TOWN },
      { fact: LifeFact.MARRIAGE, label: 'Casamento', place: NORTH_PORT },
      { fact: LifeFact.DEATH, label: 'Óbito', place: NORTH_PORT },
    ],
    relationships: [spouseOf('bride')],
  }),
  ancestor('bride', 'Celia Serra', {
    birth: '01/01/1860',
    birthProof: Proof.CERTIFICATE,
    father: 'bride-father',
    marriage: '10/04/1880, Porto',
    parentageProof: Proof.PROBABLE,
    relationships: [spouseOf('traveler')],
    sex: Sex.FEMALE,
  }),
  ancestor('bride-father', 'Dario Serra', {
    death: '01/02/1890 (informado por Ana)',
    details: [{ label: 'Profissão', text: 'Ferreiro' }],
  }),
  ancestor('son', 'Elias Lago', {
    birth: '05/05/1885',
    birthProof: Proof.PROBABLE,
    father: 'traveler',
    mother: 'bride',
    parentageProof: Proof.PROBABLE,
  }),
  ancestor('uncle', 'Fausto Lago', { father: 'traveler', mother: 'bride' }),
  ancestor('told', 'Gina Lago', {
    father: 'traveler',
    mother: 'bride',
    proof: Proof.FAMILY,
    sex: Sex.FEMALE,
  }),
  ancestor('wife', 'Hilda Bosque', {
    baptism: '01/08/1890, Porto',
    baptismProof: Proof.ORIGINAL,
    birth: 'Por volta de 1890',
    father: 'wife-father',
    places: [
      { fact: LifeFact.BIRTH, label: 'Naturalidade', place: NORTH_PORT },
      { fact: LifeFact.BAPTISM, label: 'Batismo', place: NORTH_PORT },
    ],
    sex: Sex.FEMALE,
  }),
  ancestor('wife-father', 'Igor Bosque', { father: 'wife-grandfather', proof: Proof.BOOK }),
  ancestor('wife-grandfather', 'Jonas Bosque'),
  ancestor('heir', 'Lucas Lago', {
    father: 'son',
    isDeceased: false,
    mother: 'wife',
    relationships: [spouseOf('partner')],
    siblings: ['sister'],
  }),
  ancestor('sister', 'Marta', { sex: Sex.FEMALE }),
  ancestor('partner', 'Nina Vale', { sex: Sex.FEMALE }),
  ancestor('baby', 'Otto Lago', { father: 'heir', mother: 'partner' }),
] as const;
export const storyFamily: Family = {
  ...sampleFamily,
  branches: [
    {
      basePeople: ['heir'],
      explanation: 'Lago side',
      id: 'lago',
      name: 'Lago',
      side: FamilySide.FATHER,
    },
    {
      basePeople: ['partner'],
      explanation: 'Vale side',
      id: 'vale',
      name: 'Vale',
      side: FamilySide.MOTHER,
    },
  ],
  people,
  places: {
    port: {
      fromText: 'do Porto',
      inText: 'no Porto',
      name: 'Porto',
      position: [0, 0],
      state: 'Norte',
    },
    town: { fromText: 'da Vila', inText: 'na Vila', name: 'Vila', position: [0, 0] },
  },
  startPersonId: 'heir',
};

export function storyFamilyWith(changes: Readonly<Record<string, Partial<Person>>>): Family {
  return {
    ...storyFamily,
    people: people.map((person) => Object.assign(structuredClone(person), changes[person.id])),
  };
}
