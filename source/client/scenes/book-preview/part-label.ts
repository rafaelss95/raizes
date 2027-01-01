import type { LabelPlace } from '#source/client/scenes/book-preview/page-places';
import { textScale } from '#source/client/page/text-scale';
import { BookPart } from '#source/client/scenes/book/book-types';
import { bookTexts, pageCountText, sampleTexts } from '#source/client/texts/book-texts';
import { storiesTexts } from '#source/client/texts/stories-texts';

const labels = {
  [BookPart.DOCUMENTS]: sampleTexts.documents,
  [BookPart.INDEX]: sampleTexts.index,
  [BookPart.PEOPLE]: sampleTexts.people,
  [BookPart.STORIES]: storiesTexts.title,
  [BookPart.TREE]: bookTexts.tree,
} satisfies Record<BookPart, string>;
const LETTER_WIDTH_IN_PIXELS = 6.2;
const LINE_WIDTH_IN_PIXELS = 100;
const SMALLEST_WIDTH_IN_PIXELS = 62;

export class PartLabel {
  readonly element = document.createElement('div');
  readonly part: BookPart;
  readonly width: number;
  readonly #count = document.createElement('small');
  readonly #line = document.createElement('i');

  constructor(part: BookPart) {
    this.part = part;
    const width = Math.max(SMALLEST_WIDTH_IN_PIXELS, labels[part].length * LETTER_WIDTH_IN_PIXELS);
    this.width = width * textScale();
    const name = document.createElement('span');
    name.className = 'part-label-name';
    name.textContent = labels[part];
    this.#count.className = 'part-label-count';
    this.#line.className = 'part-label-line';
    this.element.className = 'part-label';
    this.element.dataset.part = 'part-label';
    this.element.setAttribute('aria-hidden', 'true');
    for (const piece of [this.#line, name, this.#count]) {
      this.element.append(piece);
    }
  }

  place(goal: LabelPlace | null): void {
    this.element.dataset.shown = String(goal != null);
    if (goal != null) {
      const { width, x, y } = goal;
      this.element.style.transform = `translate(${String(x)}px, ${String(y)}px)`;
      this.#line.style.transform = `scaleX(${String(width / LINE_WIDTH_IN_PIXELS)})`;
    }
  }

  tell(count: number): void {
    this.#count.textContent = pageCountText(count);
  }
}
