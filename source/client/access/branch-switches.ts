import type { AccessEmail } from '#source/client/access/access-client';
import { allBranchIds, branchName } from '#source/client/family/branches';
import { managedBranches, scopeOf } from '#source/client/family/person-scope';
import { listedText } from '#source/client/texts/joined-text';

export function branchNamesText(ids: ReadonlyArray<string>): string | null {
  const names = ids.flatMap((id) => branchName(id) || []);
  return names.length === 0 ? null : listedText(names);
}

export function branchesAfterSwitch(
  entry: AccessEmail,
  branch: string,
  isOn: boolean,
): ReadonlyArray<string> {
  const managed = managedBranches(entry);
  const chosen = allBranchIds().filter((id) => (id === branch ? isOn : managed.includes(id)));
  const own = entry.personId == null ? [] : scopeOf(entry.personId);
  const isOwn = chosen.length === own.length && chosen.every((id) => own.includes(id));
  return isOwn ? [] : chosen;
}
