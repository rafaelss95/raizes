import { viewState } from '#source/client/app/view-state';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { LinkLevel } from '#source/client/family/link-level';
import { firmestFirst, pathLevel } from '#source/client/family/path-level';

const openingLevels = firmestFirst.filter((level) => level !== LinkLevel.PROBABLE);

export function confirmationsIn(text: string | null): ReadonlyArray<LinkLevel> {
  if (text == null) {
    return openingLevels;
  }
  const chosen = new Set<string>(text.split(VALUE_SEPARATOR));
  const levels = firmestFirst.filter((level) => chosen.has(level));
  return levels.length === 0 ? openingLevels : levels;
}

export function hasConfirmationFilter(levels = viewState.confirmations): boolean {
  return levels.length > 0 && levels.length < firmestFirst.length;
}

export function isInConfirmation(id: string): boolean {
  const level = hasConfirmationFilter() ? pathLevel(id) : null;
  return level == null
    ? !hasConfirmationFilter() || isOpeningConfirmation()
    : viewState.confirmations.includes(level);
}

export function isOpeningConfirmation(levels = viewState.confirmations): boolean {
  return levels.length === openingLevels.length && !levels.includes(LinkLevel.PROBABLE);
}
