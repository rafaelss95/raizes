import type { LazyPart } from '#source/client/app/lazy-parts';
import { isGuestPage } from '#source/client/app/guest-page';
import { guestParts, pageParts } from '#source/client/app/page-parts';
import { tree3D } from '#source/client/app/view-parts';

export function backgroundParts(): ReadonlyArray<LazyPart> {
  const parts = isGuestPage() ? guestParts() : pageParts;
  return parts.filter((part) => part !== tree3D);
}
