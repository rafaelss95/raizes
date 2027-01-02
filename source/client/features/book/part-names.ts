import { BookPart } from '#source/client/scenes/book/book-types';
import { bookTexts } from '#source/client/texts/book-texts';
import { storiesTexts } from '#source/client/texts/stories-texts';

export const partNames = {
  [BookPart.DOCUMENTS]: bookTexts.documents,
  [BookPart.INDEX]: bookTexts.index,
  [BookPart.PEOPLE]: bookTexts.people,
  [BookPart.STORIES]: storiesTexts.title,
  [BookPart.TREE]: bookTexts.tree,
} satisfies Record<BookPart, string>;
