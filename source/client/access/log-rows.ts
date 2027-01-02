import type { AccessEmail } from '#source/client/access/access-client';
import type { AccessChange } from '#source/infrastructure/access-log';
import { branchNamesText } from '#source/client/access/branch-switches';
import { nameOf } from '#source/client/access/entry-name';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { findPerson } from '#source/client/family/family-store';
import { accessChangeText, changedProfileText } from '#source/client/texts/access-log-texts';
import { fullMomentText } from '#source/client/texts/moment-texts';
import { AccessAction } from '#source/infrastructure/access-log';

export function logRows(
  changes: ReadonlyArray<AccessChange>,
  entries: ReadonlyMap<string, AccessEmail>,
): ReadonlyArray<LogRow> {
  const nameFor = (email: string): string => {
    const entry = entries.get(email);
    return entry == null ? email : nameOf(entry);
  };
  return changes.map((change) => {
    const { by, createdAt, email, value } = change;
    return {
      moment: [fullMomentText(createdAt) ?? '', nameFor(by)].join(' · '),
      text: accessChangeText(change, linkedName(change)),
      title: email.length === 0 ? changedProfileText(value) : nameFor(email),
    };
  });
}

function linkedName({ action, value }: AccessChange): string | null {
  switch (action) {
    case AccessAction.ADDED:
      return null;
    case AccessAction.BRANCHES:
      return branchNamesText(value.split(VALUE_SEPARATOR));
    case AccessAction.LINKED:
      return findPerson(value)?.name ?? null;
    case AccessAction.PERMISSIONS:
    case AccessAction.PROFILE:
    case AccessAction.REMOVED:
      return null;
  }
}

export type LogRow = { moment: string; text: string; title: string };
