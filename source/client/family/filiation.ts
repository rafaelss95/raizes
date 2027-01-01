import type { Person } from '#source/client/family/family-types';
import { Filiation } from '#source/client/family/document-record';

export enum FiliationState {
  DISPUTED = 'disputed',
  NATURAL = 'natural',
}

export function filiationState({ filiations = [] }: Person): FiliationState | null {
  if (filiations.every(({ told }) => !isOutsideMarriage(told))) {
    return null;
  }
  return filiations.every(({ told }) => isOutsideMarriage(told))
    ? FiliationState.NATURAL
    : FiliationState.DISPUTED;
}

export function isOutsideMarriage(told: Filiation): boolean {
  switch (told) {
    case Filiation.ILLEGITIMATE:
      return true;
    case Filiation.LEGITIMATE:
      return false;
    case Filiation.NATURAL:
      return true;
  }
}
