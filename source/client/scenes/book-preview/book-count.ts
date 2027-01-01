import type { FamilyDocument } from '#source/client/family/family-types';
import type { SampledBook } from '#source/client/scenes/book/book-pages';
import type { BookChoice, BookPart } from '#source/client/scenes/book/book-types';
import { neededFile } from '#source/client/app/lazy-parts';
import { bookOrder } from '#source/client/scenes/book/book-types';
import { SupersededError } from '#source/errors/superseded-error';

const LONGEST_WORK_IN_MILLISECONDS = 12;

export async function measuredDocuments(
  documents: ReadonlyArray<FamilyDocument>,
  isWanted: () => boolean,
): Promise<ReadonlyMap<string, number> | null> {
  const { countedDocuments } = await neededFile(
    () => import('#source/client/scenes/book/book-pages'),
  );
  return unlessSuperseded(() => countedDocuments(documents, restWhile(isWanted)));
}

export async function measuredBook(
  choice: BookChoice,
  rootId: string,
  { isWanted = (): boolean => true, showPages = (): void => {} }: Measuring = {},
): Promise<SampledBook | null> {
  const { sampledBook } = await neededFile(() => import('#source/client/scenes/book/book-pages'));
  return unlessSuperseded(() =>
    sampledBook(choice, { rest: restWhile(isWanted), showPages }, rootId),
  );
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

async function unlessSuperseded<T>(run: () => Promise<T>): Promise<T | null> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof SupersededError) {
      return null;
    }
    throw error;
  }
}

type Measuring = { isWanted?: () => boolean; showPages?: (book: SampledBook) => void };
