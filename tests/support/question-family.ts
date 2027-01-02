import type { Family, Hypothesis, Person } from '#source/client/family/family-types';
import { Proof } from '#source/client/family/family-types';
import { sceneFamily } from '#tests/support/scene-family';

export const questionHypothesis: Hypothesis = {
  badge: 'Clue',
  bodyHtml: '<p>Seen in <b>a list</b></p>',
  branch: 'Lago',
  id: 'tied',
  isClue: true,
  personIds: ['grandfather'],
  title: 'Was he a baker?',
};
const base = {
  children: [],
  generation: 4,
  isDeceased: true,
  links: [],
  notes: [],
  proof: Proof.CERTIFICATE,
  relationships: [],
  shortBirth: '',
} as const;
const elder: Person = {
  ...base,
  children: ['grandfather'],
  id: 'elder',
  name: 'Ivo Lago',
  researchIds: ['old-branch'],
};
const ancestress: Person = { ...base, id: 'ancestress', isDeceased: false, name: 'Julia Serra' };
const cousin: Person = { ...base, id: 'cousin', isCollateral: true, name: 'Lia Vale' };
const alone: Hypothesis = {
  ...questionHypothesis,
  id: 'alone',
  isClue: false,
  personIds: [],
  title: 'Who was Rui?',
};

export function questionFamily(
  ofGrandfather: Partial<Person> = {},
  ofFather: Partial<Person> = {},
): Family {
  const changes: Readonly<Record<string, Partial<Person>>> = {
    father: { birth: '01/02/1905, Porto/SP', ...ofFather },
    grandfather: {
      birth: 'Born por volta de 1882',
      father: 'elder',
      mother: 'ancestress',
      place: 'Porto/SP',
      proof: Proof.CERTIFICATE,
      shortBirth: '',
      shortDeath: '',
      ...ofGrandfather,
    },
  };
  const people = sceneFamily.people.map((person) =>
    Object.assign(structuredClone(person), changes[person.id]),
  );
  return {
    ...sceneFamily,
    documents: [],
    hypotheses: [questionHypothesis, alone],
    people: [people, elder, ancestress, cousin].flat(),
    places: {
      ...sceneFamily.places,
      port: {
        fromText: 'do Porto',
        inText: 'no Porto',
        name: 'Porto',
        position: [0, 0],
        records: 'Shelf 7',
        state: 'SP',
      },
    },
  };
}
