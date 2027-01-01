import type { LinkLevel } from '#source/client/family/link-level';
import { viewState } from '#source/client/app/view-state';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { isWeakLevel } from '#source/client/family/link-level';
import { firmestFirst, pathLevel } from '#source/client/family/path-level';

export const openingConfirmations: ReadonlyArray<LinkLevel> = firmestFirst.filter(
  (level) => !isWeakLevel(level),
);

export function chosenConfirmations(chosen: ReadonlyArray<string>): ReadonlyArray<LinkLevel> {
  const levels = firmestFirst.filter((level) => chosen.includes(level));
  return levels.length === 0 ? firmestFirst : levels;
}

export function confirmationsIn(text: string | null): ReadonlyArray<LinkLevel> {
  const chosen = new Set(text?.split(VALUE_SEPARATOR));
  const levels = firmestFirst.filter((level) => chosen.has(level));
  return levels.length === 0 ? openingConfirmations : levels;
}

export function confirmationsWith(id: string): ReadonlyArray<LinkLevel> {
  const level = pathLevel(id);
  const reached =
    level == null ? firmestFirst : firmestFirst.slice(0, firmestFirst.indexOf(level) + 1);
  return firmestFirst.filter(
    (known) => viewState.confirmations.includes(known) || reached.includes(known),
  );
}

export function hasConfirmationFilter(levels = viewState.confirmations): boolean {
  return levels.length > 0 && levels.length < firmestFirst.length;
}

export function isInConfirmation(id: string): boolean {
  if (!hasConfirmationFilter()) {
    return true;
  }
  const level = pathLevel(id);
  return level == null ? isOpeningConfirmation() : viewState.confirmations.includes(level);
}

export function isOpeningConfirmation(levels = viewState.confirmations): boolean {
  return (
    levels.length === openingConfirmations.length &&
    openingConfirmations.every((level) => levels.includes(level))
  );
}
