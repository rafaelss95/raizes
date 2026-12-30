import type { Family, Person } from '#source/client/family/family-types';
import { LifeFact } from '#source/client/family/family-types';
import { sceneFamily } from '#tests/support/scene-family';

const HARBOR = 'Porto, Brasil';
const ISLAND = 'Ilha, Brasil';
const SHORE = 'Praia, Brasil';
const VALLEY = 'Vale, Praia, Brasil';
const lives: Readonly<Record<string, Partial<Person>>> = {
  child: {
    birth: '02/03/2001, Porto',
    places: [
      { fact: LifeFact.BIRTH, label: 'Nascimento', place: HARBOR },
      { label: 'Residência', place: HARBOR },
    ],
  },
  father: {
    birth: '05/06/1970, Vale',
    places: [{ fact: LifeFact.BIRTH, label: 'Nascimento', place: VALLEY }],
  },
  grandfather: {
    birth: 'Por volta de 1930, Ilha',
    death: 'Antes de 03/04/1999 (informado pela família)',
    details: [{ fact: LifeFact.LATER_MARRIAGE, label: 'Casamento', text: '04/05/1960, Porto' }],
    marriage: '06/07/1955, Porto',
    places: [
      { fact: LifeFact.BURIAL, label: 'Sepultamento', place: `Cemitério do ${HARBOR}` },
      { fact: LifeFact.DEATH, label: 'Óbito', place: HARBOR },
      { fact: LifeFact.LATER_MARRIAGE, label: 'Casamento', place: HARBOR },
      { fact: LifeFact.MARRIAGE, label: 'Casamento', place: HARBOR },
      { fact: LifeFact.BIRTH, isProbable: true, label: 'Nascimento', place: ISLAND },
      { label: 'Residência em 1962', place: 'Lugar perdido, Brasil' },
    ],
  },
  grandmother: {
    places: [
      { fact: LifeFact.BIRTH, label: 'Naturalidade', place: SHORE },
      { label: 'Residência em 1962', place: VALLEY },
    ],
  },
};
export const mapFamily: Family = {
  ...sceneFamily,
  mapReferences: [
    { name: 'Farol', position: [-12, -45], scale: 1 },
    { name: 'Porto', position: [-10, -38], scale: 1 },
    { name: 'Longe', position: [-12, -45], scale: 5000 },
  ],
  people: sceneFamily.people.map((person) => withLife(person)),
};

function withLife(person: Person): Person {
  return { ...person, ...lives[person.id] };
}
