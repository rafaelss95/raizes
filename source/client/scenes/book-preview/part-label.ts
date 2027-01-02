import { textScale } from '#source/client/page/text-scale';
import { BookPart } from '#source/client/scenes/book/book-types';
import { bookTexts, sampleTexts } from '#source/client/texts/book-texts';
import { storiesTexts } from '#source/client/texts/stories-texts';

const LETTER_WIDTH_IN_PIXELS = 6.2;
const SMALLEST_WIDTH_IN_PIXELS = 62;
export const partLabels = {
  [BookPart.DOCUMENTS]: sampleTexts.documents,
  [BookPart.INDEX]: sampleTexts.index,
  [BookPart.PEOPLE]: sampleTexts.people,
  [BookPart.STORIES]: storiesTexts.title,
  [BookPart.TREE]: bookTexts.tree,
} satisfies Record<BookPart, string>;

export function labelWidth(part: BookPart): number {
  const width = partLabels[part].length * LETTER_WIDTH_IN_PIXELS;
  return Math.max(SMALLEST_WIDTH_IN_PIXELS, width) * textScale();
}
