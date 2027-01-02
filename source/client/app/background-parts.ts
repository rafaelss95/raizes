import type { LazyPart, StartPart } from '#source/client/app/lazy-parts';
import { isGuestPage } from '#source/client/app/guest-page';
import { guestParts, pageParts } from '#source/client/app/page-parts';
import { tree3D } from '#source/client/app/view-parts';

const fallingLeaves: LazyPart = {
  actions: [],
  load: async (): Promise<StartPart> => {
    const { startFallingLeaves } = await import('#source/client/motion/leaves-start');
    return startFallingLeaves;
  },
  windowName: null,
};

export function backgroundParts(): ReadonlyArray<LazyPart> {
  const parts = isGuestPage() ? guestParts() : pageParts;
  return [fallingLeaves, ...parts.filter((part) => part !== tree3D)];
}
