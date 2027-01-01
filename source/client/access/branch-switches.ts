import type { AccessEmail } from '#source/client/access/access-client';
import { allBranchIds, branchName } from '#source/client/family/branches';
import { managedBranches, scopeOf } from '#source/client/family/person-scope';
import { escapedHtml } from '#source/client/page/dom';
import { accessTexts } from '#source/client/texts/access-texts';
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

export function branchSwitchesHtml(entry: AccessEmail): string {
  const managed = managedBranches(entry);
  const switches = allBranchIds().map((id) => {
    const checked = managed.includes(id) ? ' checked' : '';
    return `<label class="access-switch"><span class="access-about"><span class="access-name">${escapedHtml(branchName(id))}</span></span><input class="switch" data-branch="${escapedHtml(id)}" id="access-branch-${escapedHtml(id)}" role="switch" type="checkbox"${checked} /></label>`;
  });
  return `<div aria-labelledby="access-branches-label" class="access-field" role="group"><span class="access-label" id="access-branches-label">${accessTexts.branches}</span><div class="access-switches">${switches.join('')}</div></div><p class="access-note">${accessTexts.branchesNote}</p>`;
}
