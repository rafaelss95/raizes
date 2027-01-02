import type { SampledBook } from '#source/client/scenes/book/book-pages';
import type { BookChoice, PickedPart } from '#source/client/scenes/book/book-types';
import { Store } from '#source/client/app/store';
import { partCounts } from '#source/client/scenes/book-preview/book-count';
import {
  chosenIds,
  chosenParts,
  fixedParts,
  keptIds,
} from '#source/client/scenes/book/book-selection';
import { bookOrder, BookPart, isPicked } from '#source/client/scenes/book/book-types';

const nothingCounted = { documentPages: new Map(), pages: new Map(), personCount: 0 };
export const bookCounts = new Store<BookCounts>(nothingCounted);

function areDocumentsCounted(): boolean {
  return [...keptIds(BookPart.DOCUMENTS)].every((id) => hasDocumentPages(id));
}

export function countPages(part: BookPart): number | null {
  if (!isPicked(part)) {
    return bookCounts.current().pages.get(part) ?? null;
  }
  switch (part) {
    case BookPart.DOCUMENTS:
      return areDocumentsCounted() ? documentPageCount(keptIds(part)) : null;
    case BookPart.PEOPLE:
      return peoplePageCount(part);
  }
}

export function documentPageCount(ids: Iterable<string>): number {
  const { documentPages } = bookCounts.current();
  let total = 0;
  for (const id of ids) {
    total += documentPages.get(id) ?? 0;
  }
  return total;
}

export function forgetPageCounts(): void {
  bookCounts.change(nothingCounted);
}

export function hasDocumentPages(id: string): boolean {
  return bookCounts.current().documentPages.has(id);
}

export function rememberCounts(book: SampledBook, personCount: number): void {
  const before = bookCounts.current();
  bookCounts.change({
    ...before,
    pages: new Map([[...before.pages], [...partCounts(book)]].flat()),
    personCount: personCount === 0 ? before.personCount : personCount,
  });
  rememberDocumentPages(book.documentPages);
}

export function rememberDocumentPages(counts: ReadonlyMap<string, number>): void {
  const before = bookCounts.current();
  bookCounts.change({
    ...before,
    documentPages: new Map([[...before.documentPages], [...counts]].flat()),
  });
}

export function totalPages(): number | null {
  const parts = chosenParts();
  const counts = bookOrder.flatMap((part) => (parts.has(part) ? [countPages(part)] : []));
  let total = 0;
  for (const count of counts) {
    if (count == null) {
      return null;
    }
    total += count;
  }
  return total;
}

export function uncountedChoice(): BookChoice | null {
  const uncountedParts = bookOrder.filter(
    (part) => part !== BookPart.DOCUMENTS && countPages(part) == null,
  );
  return uncountedParts.length === 0
    ? null
    : {
        documentIds: new Set(),
        parts: new Set([[...fixedParts], uncountedParts].flat()),
        personIds: keptIds(BookPart.PEOPLE),
      };
}

function peoplePageCount(part: PickedPart): number | null {
  const { pages: measuredPages, personCount } = bookCounts.current();
  const pages = measuredPages.get(part);
  if (pages == null || personCount === 0) {
    return null;
  }
  const ids = chosenIds(part);
  const { size } = ids.size === 0 ? keptIds(part) : ids;
  return Math.max(1, Math.round((pages * size) / personCount));
}

type BookCounts = {
  documentPages: ReadonlyMap<string, number>;
  pages: ReadonlyMap<BookPart, number>;
  personCount: number;
};
