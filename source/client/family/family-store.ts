import type { Family, Person } from '#source/client/family/family-types';
import { Store } from '#source/client/app/store';
import { MissingFamilyError } from '#source/errors/missing-family-error';

export const familyChanges = new Store(0);
let loadedFamily: Family | null = null;
let peopleById: ReadonlyMap<string, Person> | null = null;

export function family(): Family {
  if (loadedFamily == null) {
    throw new MissingFamilyError('The family is read before it is set');
  }
  return loadedFamily;
}

export function findPerson(id: string | null | undefined): Person | null {
  return id == null ? null : (peopleById?.get(id) ?? null);
}

export function isGuest(): boolean {
  return family().isGuest === true;
}

export function isKnownPerson(id: string | null | undefined): id is string {
  return findPerson(id) != null;
}

export function personOf(id: string): Person {
  const person = findPerson(id);
  if (person == null) {
    throw new MissingFamilyError('The family has no person with this identifier');
  }
  return person;
}

export function setFamily(loaded: Family): void {
  loadedFamily = loaded;
  peopleById = new Map(loaded.people.map((person) => [person.id, person]));
  familyChanges.change(familyChanges.current() + 1);
}
