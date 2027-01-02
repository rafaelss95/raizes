import type {
  BookPress,
  BookSurface,
  Drawing,
  ImageArea,
  ShapeLook,
  WrittenSize,
} from '#source/client/scenes/book/book-press';
import type { PageSize, TextPlace, TextStyle } from '#source/client/scenes/book/book-types';
import { bookColors, TextAlign, textStyles } from '#source/client/scenes/book/book-types';
import { createdPdfPress } from '#source/client/scenes/book/pdf-press';

const ROUNDING_IN_POINTS = 0.001;

export class BookWriter {
  readonly #mentions = new Map<string, Set<number>>();
  readonly #origins = new Set<string>();
  readonly #pages: BookPage[] = [];
  readonly #press: BookPress;
  #top: number;

  constructor(press: BookPress) {
    this.#press = press;
    this.#top = press.paper.top;
  }

  get pageNumber(): number {
    return this.#pages.length;
  }

  get paper(): PageSize {
    return this.#press.paper;
  }

  get top(): number {
    return this.#top;
  }

  cite(origin: string): void {
    this.#origins.add(origin);
  }

  circle(x: number, y: number, radius: number, look: ShapeLook): void {
    this.#page().ellipse({ x, y }, radius, look);
  }

  finish(title: string): Promise<Uint8Array> {
    for (const [index, { footer, page }] of this.#pages.entries()) {
      if (footer == null) {
        continue;
      }
      const style = { ...textStyles.label, color: footer, size: 9 };
      const baseline = this.paper.height - 26;
      this.#draw(page, title, { style, x: this.paper.side, y: baseline });
      const number = String(index + 1);
      const x = this.paper.width - this.paper.side - this.widthOf(number, style);
      this.#draw(page, number, { style, x, y: baseline });
    }
    return this.#press.finish(title, [...this.#origins]);
  }

  line(text: string, y: number, style: TextStyle, place = this.#fullWidth()): void {
    this.#lineOn(this.#page(), { place, style, text, y });
  }

  lineOnPage(pageNumber: number, line: PlacedLine): void {
    const page = this.#pages[pageNumber - 1]?.page;
    if (page != null) {
      this.#lineOn(page, line);
    }
  }

  mention(id: string): void {
    const pages = this.#mentions.get(id) ?? new Set();
    pages.add(this.pageNumber);
    this.#mentions.set(id, pages);
  }

  moveTo(top: number): void {
    this.#top = top;
  }

  pagesOf(id: string): ReadonlyArray<number> {
    return [...(this.#mentions.get(id) ?? [])];
  }

  path(data: string, look: ShapeLook): void {
    this.#page().path(data, look);
  }

  photo(file: string, area: ImageArea, writeMissing: () => void): Promise<boolean> {
    return this.#page().photo(file, area, writeMissing);
  }

  picture(drawing: Drawing, area: ImageArea): Promise<void> {
    return this.#page().picture(drawing, area);
  }

  rectangle(area: ImageArea, look: ShapeLook): void {
    this.#page().rectangle(area, look);
  }

  room(height: number): void {
    if (this.#top + height > this.paper.height - this.paper.bottom) {
      this.startPage();
    }
  }

  rule(): void {
    this.#page().line(
      { x: this.paper.side, y: this.#top },
      { x: this.paper.width - this.paper.side, y: this.#top },
      bookColors.rule,
    );
  }

  skip(height: number): void {
    this.#top += height;
  }

  startPage(background = this.paper.background, footer: string | null = bookColors.soft): void {
    this.#pages.push({ footer, page: this.#press.addPage(background) });
    this.#top = this.paper.top;
  }

  turnedLine(text: string, { angle, style, x, y }: TurnedLine): void {
    const width = this.widthOf(text, style);
    const half = width / 2;
    const shift = style.size * 0.34;
    this.#page().text(this.#press.metrics.printable(text, style.font), {
      ...style,
      angle,
      width,
      x: x - half * Math.cos(angle) - shift * Math.sin(angle),
      y: y - half * Math.sin(angle) + shift * Math.cos(angle),
    });
  }

  widthOf(text: string, size: WrittenSize): number {
    return this.#press.metrics.widthOf(text, size);
  }

  wrapped(text: string, style: TextStyle, width: number): ReadonlyArray<string> {
    return text.split('\n').flatMap((paragraph) => {
      const lines: string[] = [];
      let line = '';
      let lineWidth = 0;
      const words = paragraph.split(' ').flatMap((word) => this.#pieces(word, style, width));
      for (const word of words) {
        const longerWidth = this.#longerWidth({ text: line, width: lineWidth }, word, {
          style,
          width,
        });
        const isNewLine = line.length > 0 && longerWidth > width;
        if (isNewLine) {
          lines.push(line);
        }
        const isFirst = isNewLine || line.length === 0;
        line = isFirst ? word : `${line} ${word}`;
        lineWidth = isFirst ? this.widthOf(word, style) : longerWidth;
      }
      lines.push(line);
      return lines;
    });
  }

  write(text: string, style: TextStyle, place = this.#fullWidth()): void {
    for (const line of this.wrapped(text, style, place.width)) {
      this.room(style.lineHeight);
      this.line(line, this.#top + style.size, style, place);
      this.#top += style.lineHeight;
    }
  }

  #draw(page: BookSurface, text: string, { style, x, y }: DrawnText): void {
    const width = this.widthOf(text, style);
    page.text(this.#press.metrics.printable(text, style.font), { ...style, width, x, y });
  }

  #fullWidth(): TextPlace {
    const { side, width } = this.paper;
    return { width: width - side * 2, x: side };
  }

  #lineOn(page: BookSurface, { place, style, text, y }: PlacedLine): void {
    const free = place.width - this.widthOf(text, style);
    this.#draw(page, text, { style, x: place.x + free * shareBefore(place.align), y });
  }

  #longerWidth(line: MeasuredLine, word: string, { style, width }: LineFit): number {
    const last = line.text.slice(-1);
    const added = this.widthOf(`${last} ${word}`, style) - this.widthOf(last, style);
    const longer = line.width + added;
    const isNearLimit = Math.abs(longer - width) < ROUNDING_IN_POINTS;
    return isNearLimit ? this.widthOf(`${line.text} ${word}`, style) : longer;
  }

  #page(): BookSurface {
    if (this.#pages.length === 0) {
      this.startPage();
    }
    return this.#pages.at(-1)?.page ?? this.#press.addPage(bookColors.paper);
  }

  #pieces(word: string, style: TextStyle, width: number): ReadonlyArray<string> {
    if (this.widthOf(word, style) <= width) {
      return [word];
    }
    const pieces: string[] = [];
    let piece = '';
    for (const character of word) {
      if (piece.length > 0 && this.widthOf(piece + character, style) > width) {
        pieces.push(piece);
        piece = '';
      }
      piece += character;
    }
    return [pieces, piece].flat();
  }
}

export async function createdWriter(paper?: PageSize): Promise<BookWriter> {
  return new BookWriter(await createdPdfPress(paper));
}

function shareBefore(align = TextAlign.START): number {
  switch (align) {
    case TextAlign.CENTER:
      return 0.5;
    case TextAlign.END:
      return 1;
    case TextAlign.START:
      return 0;
  }
}

type BookPage = { footer: string | null; page: BookSurface };

type DrawnText = { style: TextStyle; x: number; y: number };

type LineFit = { style: TextStyle; width: number };

type MeasuredLine = { text: string; width: number };

type PlacedLine = { place: TextPlace; style: TextStyle; text: string; y: number };

type TurnedLine = { angle: number; style: TextStyle; x: number; y: number };
