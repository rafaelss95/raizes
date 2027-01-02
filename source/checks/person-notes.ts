import type { StoredPerson } from '#source/family-file/stored-family';

export function personNotes({
  notes,
  places = [],
  relationships,
  searchHint = '',
}: StoredPerson): ReadonlyArray<string> {
  return [
    notes,
    places.map(({ reason = '' }) => reason),
    relationships.map(({ note = '' }) => note),
    searchHint,
  ].flat();
}
