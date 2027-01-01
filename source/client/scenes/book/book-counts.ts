import type { SampledBook } from '#source/client/scenes/book/book-pages';
import type { BookChoice, PickedPart } from '#source/client/scenes/book/book-types';
import { partCounts } from '#source/client/scenes/book-preview/book-count';
import {
  chosenIds,
  chosenParts,
  fixedParts,
  keptIds,
} from '#source/client/scenes/book/book-selection';
import { bookOrder, BookPart, isPicked } from '#source/client/scenes/book/book-types';

const documentPages = new Map<string, number>();
const measured: MeasuredBook = { pages: new Map(), personCount: 0 };

function areDocumentsCounted(): boolean {
  return [...keptIds(BookPart.DOCUMENTS)].every((id) => documentPages.has(id));
}

export function countPages(part: BookPart): number | null {
  if (!isPicked(part)) {
    return measured.pages.get(part) ?? null;
  }
  switch (part) {
    case BookPart.DOCUMENTS:
      return areDocumentsCounted() ? documentPageCount(keptIds(part)) : null;
    case BookPart.PEOPLE:
      return peoplePageCount(part);
  }
}

export function documentPageCount(ids: Iterable<string>): number {
  let total = 0;
  for (const id of ids) {
    total += documentPages.get(id) ?? 0;
  }
  return total;
}

export function forgetPageCounts(): void {
  documentPages.clear();
  measured.pages.clear();
  measured.personCount = 0;
}

export function hasDocumentPages(id: string): boolean {
  return documentPages.has(id);
}

export function rememberCounts(book: SampledBook, personCount: number): void {
  for (const [part, count] of partCounts(book)) {
    measured.pages.set(part, count);
  }
  rememberDocumentPages(book.documentPages);
  measured.personCount = personCount === 0 ? measured.personCount : personCount;
}

export function rememberDocumentPages(counts: ReadonlyMap<string, number>): void {
  for (const [id, count] of counts) {
    documentPages.set(id, count);
  }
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
  const pages = measured.pages.get(part);
  if (pages == null || measured.personCount === 0) {
    return null;
  }
  const ids = chosenIds(part);
  const { size } = ids.size === 0 ? keptIds(part) : ids;
  return Math.max(1, Math.round((pages * size) / measured.personCount));
}

type MeasuredBook = { pages: Map<BookPart, number>; personCount: number };
