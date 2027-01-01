import type { Family, Person } from '#source/client/family/family-types';
import { Proof, Sex } from '#source/client/family/family-types';
import { sceneFamily } from '#tests/support/scene-family';

export function repeatedAncestors(generationCount: number): Family {
  return {
    ...sceneFamily,
    documents: [],
    meetings: [],
    people: [...Array.from({ length: generationCount }).keys()].flatMap((generation) => [
      parent(`person-${generation}-0`, Sex.MALE, generation, generationCount),
      parent(`person-${generation}-1`, Sex.FEMALE, generation, generationCount),
    ]),
    startPersonId: 'person-0-0',
  };
}

function parent(id: string, sex: Sex, generation: number, generationCount: number): Person {
  const above = generation + 1;
  return {
    children: generation === 0 ? [] : [`person-${generation - 1}-0`, `person-${generation - 1}-1`],
    generation,
    id,
    links: [],
    name: 'Ana Rocha',
    notes: [],
    proof: Proof.FAMILY,
    relationships: [],
    sex,
    shortBirth: '',
    ...(above < generationCount && { father: `person-${above}-0`, mother: `person-${above}-1` }),
  };
}
