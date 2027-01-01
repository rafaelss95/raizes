import { ProbablePeople, viewState } from '#source/client/app/view-state';
import { family } from '#source/client/family/family-store';
import { LinkLevel } from '#source/client/family/link-level';
import { pathLevel } from '#source/client/family/path-level';

export function countPeople(): PeopleCount {
  const { people } = family();
  const probable = people.filter(({ id }) => isProbable(id)).length;
  return { firm: people.length - probable, probable };
}

export function isHiddenProbable(id: string): boolean {
  return viewState.probablePeople === ProbablePeople.HIDDEN && isProbable(id);
}

function isProbable(id: string): boolean {
  return pathLevel(id) === LinkLevel.PROBABLE;
}

type PeopleCount = { firm: number; probable: number };
