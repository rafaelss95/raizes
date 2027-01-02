import type { Person } from '#source/client/family/family-types';
import type { Portrait } from '#source/client/family/portrait';
import { sampleFamily } from '#tests/support/sample-family';

export function withPortrait(
  id: string,
  portrait: Portrait,
  family = sampleFamily,
): ReadonlyArray<Person> {
  return family.people.map((person) => (person.id === id ? pictured(person, portrait) : person));
}

function pictured(person: Person, portrait: Portrait): Person {
  return { ...person, portrait };
}
