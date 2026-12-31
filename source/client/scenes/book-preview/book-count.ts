import type { SampledBook } from '#source/client/scenes/book/book-pages';
import type { BookPart } from '#source/client/scenes/book/book-types';
import { neededFile } from '#source/client/app/lazy-parts';
import { bookOrder } from '#source/client/scenes/book/book-types';
import { SupersededError } from '#source/errors/superseded-error';

const LONGEST_WORK_IN_MILLISECONDS = 12;

export async function measuredBook(
  parts: ReadonlySet<BookPart>,
  rootId: string,
  isWanted: () => boolean = () => true,
): Promise<SampledBook | null> {
  const { sampledBook } = await neededFile(() => import('#source/client/scenes/book/book-pages'));
  try {
    return await sampledBook(parts, restWhile(isWanted), rootId);
  } catch (error) {
    if (error instanceof SupersededError) {
      return null;
    }
    throw error;
  }
}

export function partCounts({ pages, starts }: SampledBook): ReadonlyMap<BookPart, number> {
  const parts = bookOrder.filter((part) => starts.has(part));
  return new Map(
    parts.map((part, index) => {
      const next = parts[index + 1];
      const end = (next == null ? null : starts.get(next)) ?? pages.length + 1;
      return [part, end - (index === 0 ? 1 : (starts.get(part) ?? 1))];
    }),
  );
}

function restWhile(isWanted: () => boolean): () => Promise<void> {
  let start = performance.now();
  return async () => {
    if (!isWanted()) {
      throw new SupersededError('The choices of the book changed');
    }
    if (performance.now() - start < LONGEST_WORK_IN_MILLISECONDS) {
      return;
    }
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
    start = performance.now();
  };
}
