import { StorageKey } from '#source/client/app/browser-storage';

export const everythingStored = {
  [StorageKey.BOOK]: JSON.stringify({ leftOut: [] }),
  [StorageKey.OPENING]: 'seen',
} satisfies Partial<Record<StorageKey, string>>;
