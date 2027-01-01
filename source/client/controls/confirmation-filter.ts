import { viewState } from '#source/client/app/view-state';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { LinkLevel } from '#source/client/family/link-level';
import { pathLevel } from '#source/client/family/path-level';

export const everyLevel: ReadonlyArray<LinkLevel> = Object.values(LinkLevel);
export const usualLevels: ReadonlyArray<LinkLevel> = everyLevel.filter(
  (level) => level !== LinkLevel.PROBABLE,
);

export function confirmationsIn(text: string | null): ReadonlyArray<LinkLevel> {
  const chosen = new Set<string>(text?.split(VALUE_SEPARATOR));
  const levels = everyLevel.filter((level) => chosen.has(level));
  return levels.length === 0 ? usualLevels : levels;
}

export function hasConfirmationFilter(levels = viewState.confirmations): boolean {
  return levels.length > 0 && !areUsual(levels);
}

export function hasEveryLevel(): boolean {
  return [0, everyLevel.length].includes(viewState.confirmations.length);
}

export function isInConfirmation(id: string): boolean {
  if (hasEveryLevel()) {
    return true;
  }
  const level = pathLevel(id);
  return areUsual(viewState.confirmations)
    ? level !== LinkLevel.PROBABLE
    : level != null && viewState.confirmations.includes(level);
}

export function isKeptByConfirmation(id: string): boolean {
  return !isConfirmationNarrowed() || isInConfirmation(id);
}

export function isConfirmationNarrowed(): boolean {
  return hasConfirmationFilter() && !hasEveryLevel();
}

function areUsual(levels: ReadonlyArray<LinkLevel>): boolean {
  return levels.join(VALUE_SEPARATOR) === usualLevels.join(VALUE_SEPARATOR);
}
