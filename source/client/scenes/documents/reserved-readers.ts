import type { ReservedReader } from '#source/client/family/locked-document';
import type { BranchAdministrator } from '#source/infrastructure/stored-profiles';
import { listAt, textOrNull } from '#source/client/app/api-client';
import { isOfBranches, managedBranches } from '#source/client/family/person-scope';
import { textsOf, valueAt } from '#source/infrastructure/json-values';
import { reservedReachOrNull, ReservedReach } from '#source/infrastructure/profile-permissions';

const readers: ReservedReaders = {
  administratorReach: ReservedReach.BRANCH,
  administrators: [],
  familyReach: ReservedReach.CITED,
};

export function readerOf(personId: string): ReservedReader {
  const administrator = readers.administrators.find((each) => each.personId === personId);
  return administrator == null
    ? readerAs({ branches: [], personId }, readers.familyReach)
    : readerAs(administrator, readers.administratorReach);
}

export function readerAs(
  { branches, personId }: BranchAdministrator,
  reach: ReservedReach,
): ReservedReader {
  const scopeBranches = managedBranches({ branches, personId });
  return { isNear: (id) => isOfBranches(id, scopeBranches), personId, reach };
}

export function reservedReadersFrom(body: unknown): ReservedReaders {
  return {
    administratorReach:
      reservedReachOrNull(valueAt(body, 'administratorReach')) ?? ReservedReach.BRANCH,
    administrators: listAt(body, 'administrators').flatMap((entry) => {
      const personId = textOrNull(valueAt(entry, 'personId'));
      return personId == null ? [] : [{ branches: textsOf(valueAt(entry, 'branches')), personId }];
    }),
    familyReach: reservedReachOrNull(valueAt(body, 'familyReach')) ?? ReservedReach.CITED,
  };
}

export function setReservedReaders(known: ReservedReaders): void {
  Object.assign(readers, known);
}

export type ReservedReaders = {
  administratorReach: ReservedReach;
  administrators: ReadonlyArray<BranchAdministrator>;
  familyReach: ReservedReach;
};
