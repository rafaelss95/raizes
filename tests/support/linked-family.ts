import type { Family, Person } from '#source/client/family/family-types';
import { sampleFamily } from '#tests/support/sample-family';

export function familyWith(changes: Readonly<Record<string, Partial<Person>>>): Family {
  const people = sampleFamily.people.map((person) => ({ ...person, ...changes[person.id] }));
  return { ...sampleFamily, people };
}
