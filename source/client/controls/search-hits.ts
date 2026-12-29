import type { Person } from '#source/client/family/family-types';
import { normalizedText, searchedNames } from '#source/client/family/names';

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
