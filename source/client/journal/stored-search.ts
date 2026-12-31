import type { Search } from '#source/client/family/family-types';
import { listAt, textAt } from '#source/client/app/api-client';
import { SearchOutcome } from '#source/client/family/family-types';

const outcomes = new Map<string, SearchOutcome>(
  Object.values(SearchOutcome).map((outcome) => [outcome, outcome]),
);

export function searchesAt(body: unknown): ReadonlyArray<Search> {
  return listAt(body, 'searches').flatMap((entry) => searchFrom(entry) ?? []);
}

function searchFrom(entry: unknown): Search | null {
  const outcome = outcomes.get(textAt(entry, 'outcome'));
  const address = textAt(entry, 'address');
  const names = listAt(entry, 'names').map(String);
  const place = textAt(entry, 'place');
  const title = textAt(entry, 'title');
  const years = textAt(entry, 'years');
  return outcome == null
    ? null
    : {
        createdAt: textAt(entry, 'createdAt'),
        outcome,
        personIds: listAt(entry, 'personIds').map(String),
        text: textAt(entry, 'text'),
        ...(address.length > 0 && { address }),
        ...(names.length > 0 && { names }),
        ...(place.length > 0 && { place }),
        ...(title.length > 0 && { title }),
        ...(years.length > 0 && { years }),
      };
}
