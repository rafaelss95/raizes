import type { Person } from '#source/client/family/family-types';
import { normalizedText, searchedNames } from '#source/client/family/names';
import { comparePeople } from '#source/client/family/people-list';

export function foundPeople(
  people: ReadonlyArray<Person>,
  searchText: string,
): ReadonlyArray<Person> {
  const listed = people.filter(({ isPlaceholder }) => isPlaceholder !== true);
  return searchText.length === 0 ? listed.toSorted(comparePeople) : searchHits(listed, searchText);
}

export function searchHits(
  people: ReadonlyArray<Person>,
  searchText: string,
): ReadonlyArray<Person> {
  const query = normalizedText(searchText);
  const named = people.filter((person) =>
    searchedNames(person).some((text) => normalizedText(text).includes(query)),
  );
  const hits =
    named.length > 0
      ? named
      : people.filter(({ notes }) => notes.some((note) => normalizedText(note).includes(query)));
  return hits.toSorted((one, other) => nameRank(one, query) - nameRank(other, query));
}

function nameRank({ name }: Person, query: string): number {
  return normalizedText(name).startsWith(query) ? 0 : 1;
}
