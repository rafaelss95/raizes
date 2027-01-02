import { viewState } from '#source/client/app/view-state';
import { allBranchIds, branchesOf, branchName } from '#source/client/family/branches';
import { family, personOf } from '#source/client/family/family-store';
import { splitName } from '#source/client/family/names';
import { escapedHtml } from '#source/client/page/dom';
import { viewCopy } from '#source/client/texts/view-texts';
import { grandparentColor } from '#source/client/tree/fan/fan-colors';
import { drawnFan } from '#source/client/views/fan-store';
import { isFanView } from '#source/client/views/shown-view';

const GRANDPARENTS_OF_SIDE = 2;
const lit: LitFamilies = { grandparents: [] };

export function clearFanFamily(): void {
  lit.grandparents = [];
}

export function fanFamilies(): FanFamilies {
  const grandparents = (drawnFan()?.grandparents ?? []).filter((id) => id != null);
  const isByBranch =
    grandparents.length > 0 && grandparents.every((id) => basePersonBranches(id).length > 0);
  const chosen = grandparents.filter((id) => lit.grandparents.includes(id));
  const candidates = isByBranch || chosen.length === 0 ? grandparents : chosen;
  const { branches } = viewState;
  const isComplete = branches.length === allBranchIds().length;
  const litIds = candidates.filter((id) => {
    const own = isByBranch ? basePersonBranches(id) : (branchesOf(id) ?? []);
    return isComplete || own.some((branch) => branches.includes(branch));
  });
  return { grandparents, isByBranch, litIds };
}

export function fanFamiliesHtml(grandparents: ReadonlyArray<string | null>): string {
  const names = grandparents.map((id) => (id == null ? '' : familyName(id)));
  let order = 0;
  return grandparents
    .map((id, index) => {
      if (id == null) {
        return null;
      }
      const button = `<button class="fan-family" type="button" data-grandparent="${id}" style="--color:${grandparentColor(index)};--order:${order}">${escapedHtml(labelOf(names, index))}<i class="fan-family-mark"></i></button>`;
      order += 1;
      return button;
    })
    .join('');
}

export function isFanFamilyChosen(): boolean {
  if (!isFanView() || drawnFan() == null) {
    return false;
  }
  const { grandparents, isByBranch } = fanFamilies();
  return !isByBranch && grandparents.some((id) => lit.grandparents.includes(id));
}

export function toggleFanFamily(id: string): void {
  const { grandparents, isByBranch, litIds } = fanFamilies();
  const toggledFamily = isByBranch ? grandparents.filter((other) => isSameBranch(other, id)) : [id];
  const toggled = litIds.includes(id)
    ? litIds.filter((other) => !toggledFamily.includes(other))
    : [...new Set([litIds, toggledFamily].flat())];
  const next = toggled.length > 0 ? toggled : grandparents;
  const isEveryone = next.length === grandparents.length;
  if (isByBranch) {
    viewState.branches = allBranchIds().filter(
      (branch) => isEveryone || next.some((other) => basePersonBranches(other).includes(branch)),
    );
    return;
  }
  lit.grandparents = isEveryone ? [] : next;
  viewState.branches = allBranchIds();
}

function basePersonBranches(id: string): ReadonlyArray<string> {
  const { branches } = family();
  return branches.flatMap((branch) => (branch.basePeople.includes(id) ? [branch.id] : []));
}

function familyName(id: string): string {
  const [branch] = basePersonBranches(id);
  const { givenName, surname } = splitName(personOf(id));
  const names = [branch == null ? '' : branchName(branch), viewCopy.withoutParticle(surname)];
  return names.find((name) => name.length > 0) ?? givenName;
}

function isSameBranch(first: string, second: string): boolean {
  const branches = basePersonBranches(second);
  return basePersonBranches(first).some((branch) => branches.includes(branch));
}

function labelOf(names: ReadonlyArray<string>, index: number): string {
  const name = names[index] ?? '';
  const first = names.indexOf(name);
  const last = names.lastIndexOf(name);
  if (first === last) {
    return name;
  }
  const isSameSide = last < GRANDPARENTS_OF_SIDE || first >= GRANDPARENTS_OF_SIDE;
  const words = isSameSide ? viewCopy.grandparentWords : viewCopy.sidedGrandparentWords;
  return viewCopy.familyOf(name, words[index] ?? '');
}

export type FanFamilies = {
  grandparents: ReadonlyArray<string>;
  isByBranch: boolean;
  litIds: ReadonlyArray<string>;
};

type LitFamilies = { grandparents: ReadonlyArray<string> };
