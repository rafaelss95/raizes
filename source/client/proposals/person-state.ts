import type { CitedPerson } from '#source/client/family/document-record';

export enum PersonState {
  LIKELY = 'likely',
  NEW = 'new',
  OUTSIDE = 'outside',
  TREE = 'tree',
}

export function personStateOf({ match }: CitedPerson, isKnown: boolean): PersonState {
  if (match == null) {
    return PersonState.OUTSIDE;
  } else if (!isKnown) {
    return PersonState.NEW;
  }
  return match.isProbable === true ? PersonState.LIKELY : PersonState.TREE;
}
