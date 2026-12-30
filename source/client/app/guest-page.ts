import { AccessKind } from '#source/infrastructure/access-kind';

export function isGuestPage(): boolean {
  return document.documentElement.dataset.access === AccessKind.GUEST;
}
