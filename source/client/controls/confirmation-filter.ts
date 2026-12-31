import { viewState } from '#source/client/app/view-state';
import { kinshipLevel, LinkLevel } from '#source/client/family/link-level';

export function confirmationIn(text: string | null): LinkLevel | null {
  return Object.values(LinkLevel).find((level) => level === text) ?? null;
}

export function isInConfirmation(id: string): boolean {
  return viewState.confirmation == null || kinshipLevel(id) === viewState.confirmation;
}
