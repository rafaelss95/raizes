import { viewState } from '#source/client/app/view-state';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { LinkLevel } from '#source/client/family/link-level';
import { pathLevel } from '#source/client/family/path-level';

export const everyLevel: ReadonlyArray<LinkLevel> = Object.values(LinkLevel);

export function confirmationsIn(text: string | null): ReadonlyArray<LinkLevel> {
  const chosen = new Set<string>(text?.split(VALUE_SEPARATOR));
  const levels = everyLevel.filter((level) => chosen.has(level));
  return levels.length === 0 ? everyLevel : levels;
}

export function hasConfirmationFilter(levels = viewState.confirmations): boolean {
  return ![0, everyLevel.length].includes(levels.length);
}

export function isInConfirmation(id: string): boolean {
  const level = hasConfirmationFilter() ? pathLevel(id) : null;
  return !hasConfirmationFilter() || (level != null && viewState.confirmations.includes(level));
}
