import type { Find } from '#source/client/mysteries/finds-client';
import type { Mystery } from '#source/client/mysteries/mysteries';
import { isStillWaiting, mysteryFor } from '#source/client/mysteries/mysteries';

export function waitingFinds(id: string, finds: ReadonlyArray<Find>): ReadonlyArray<Find> {
  return finds.filter(
    ({ createdAt, mysteryId }) => mysteryFor(mysteryId)?.id === id && isStillWaiting(id, createdAt),
  );
}

export function waitingMysteries(finds: ReadonlyArray<Find>): ReadonlyArray<Mystery> {
  const waiting = new Map<string, Mystery>();
  for (const { createdAt, mysteryId } of finds) {
    const mystery = mysteryFor(mysteryId);
    if (mystery != null && isStillWaiting(mystery.id, createdAt)) {
      waiting.set(mystery.id, mystery);
    }
  }
  return [...waiting.values()];
}
