import { family } from '#source/client/family/family-store';
import { comparePeople, isPersonMatch } from '#source/client/family/people-list';

export function peopleToPick(search: string, hiddenId: string | null): ReadonlyArray<string> {
  return family()
    .people.toSorted(comparePeople)
    .flatMap(({ id }) => (id !== hiddenId && isPersonMatch(id, search) ? [id] : []));
}
