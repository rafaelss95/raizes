import type { ReservedReader } from '#source/client/family/locked-document';
import { sharesBranch } from '#source/client/family/person-scope';
import { textsOf, valueAt } from '#source/infrastructure/json-values';
import { reservedReachOrNull, ReservedReach } from '#source/infrastructure/profile-permissions';

const readers: ReservedReaders = {
  administratorIds: [],
  administratorReach: ReservedReach.BRANCH,
  familyReach: ReservedReach.CITED,
};

export function readerOf(personId: string, reach = reachOf(personId)): ReservedReader {
  return { isNear: (id) => sharesBranch(personId, id), personId, reach };
}

export function reservedReadersFrom(body: unknown): ReservedReaders {
  return {
    administratorIds: textsOf(valueAt(body, 'administratorIds')),
    administratorReach:
      reservedReachOrNull(valueAt(body, 'administratorReach')) ?? ReservedReach.BRANCH,
    familyReach: reservedReachOrNull(valueAt(body, 'familyReach')) ?? ReservedReach.CITED,
  };
}

export function setReservedReaders(known: ReservedReaders): void {
  Object.assign(readers, known);
}

function reachOf(personId: string): ReservedReach {
  return readers.administratorIds.includes(personId)
    ? readers.administratorReach
    : readers.familyReach;
}

export type ReservedReaders = {
  administratorIds: ReadonlyArray<string>;
  administratorReach: ReservedReach;
  familyReach: ReservedReach;
};
