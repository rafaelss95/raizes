import type { BookChoice, BookPart } from '#source/client/scenes/book/book-types';
import { family } from '#source/client/family/family-store';
import { bookOrder } from '#source/client/scenes/book/book-types';

export const quietSampling = {
  rest: (): Promise<void> => Promise.resolve(),
  showPages: (): void => {},
};

export function choiceOf(
  parts: Iterable<BookPart> = bookOrder,
  changes: Partial<BookChoice> = {},
): BookChoice {
  const { documents, people } = family();
  return {
    documentIds: new Set(documents.map(({ id }) => id)),
    parts: new Set(parts),
    personIds: new Set(people.map(({ id }) => id)),
    ...changes,
  };
}
