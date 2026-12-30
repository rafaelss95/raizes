import type { SampledBook } from '#source/client/scenes/book/book-pages';
import type { BookPart } from '#source/client/scenes/book/book-types';
import { bookOrder } from '#source/client/scenes/book/book-types';

const LONGEST_WORK_IN_MILLISECONDS = 12;

export async function measuredBook(
  parts: ReadonlySet<BookPart>,
  rootId: string,
): Promise<SampledBook | null> {
  try {
    const { sampledBook } = await import('#source/client/scenes/book/book-pages');
    return await sampledBook(parts, restNow(), rootId);
  } catch {
    return null;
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

function restNow(): () => Promise<void> {
  let start = performance.now();
  return async () => {
    if (performance.now() - start < LONGEST_WORK_IN_MILLISECONDS) {
      return;
    }
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
    start = performance.now();
  };
}
