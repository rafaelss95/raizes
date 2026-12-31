import type {
  BookPress,
  BookSurface,
  Drawing,
  ImageArea,
  ShapeLook,
  WrittenSize,
} from '#source/client/scenes/book/book-press';
import type { TextPlace, TextStyle } from '#source/client/scenes/book/book-types';
import {
  bookColors,
  CONTENT_WIDTH_IN_POINTS,
  pageSize,
  TextAlign,
  textStyles,
} from '#source/client/scenes/book/book-types';
import { createdPdfPress } from '#source/client/scenes/book/pdf-press';

const fullWidth: TextPlace = { width: CONTENT_WIDTH_IN_POINTS, x: pageSize.side };

export class BookWriter {
  readonly #mentions = new Map<string, Set<number>>();
  readonly #origins = new Set<string>();
  readonly #pages: BookPage[] = [];
  readonly #press: BookPress;
  #top = pageSize.top;

  constructor(press: BookPress) {
    this.#press = press;
  }

  get pageNumber(): number {
    return this.#pages.length;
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
      const baseline = pageSize.height - 26;
      this.#draw(page, title, { style, x: pageSize.side, y: baseline });
      const number = String(index + 1);
      const x = pageSize.width - pageSize.side - this.widthOf(number, style);
      this.#draw(page, number, { style, x, y: baseline });
    }
    return this.#press.finish(title, [...this.#origins]);
  }

  line(text: string, y: number, style: TextStyle, place: TextPlace = fullWidth): void {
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
    if (this.#top + height > pageSize.height - pageSize.bottom) {
      this.startPage();
    }
  }

  rule(): void {
    this.#page().line(
      { x: pageSize.side, y: this.#top },
      { x: pageSize.width - pageSize.side, y: this.#top },
      bookColors.rule,
    );
  }

  skip(height: number): void {
    this.#top += height;
  }

  startPage(background = bookColors.paper, footer: string | null = bookColors.soft): void {
    this.#pages.push({ footer, page: this.#press.addPage(background) });
    this.#top = pageSize.top;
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
      const words = paragraph.split(' ').flatMap((word) => this.#pieces(word, style, width));
      for (const word of words) {
        const longer = line.length === 0 ? word : `${line} ${word}`;
        if (line.length > 0 && this.widthOf(longer, style) > width) {
          lines.push(line);
          line = word;
        } else {
          line = longer;
        }
      }
      lines.push(line);
      return lines;
    });
  }

  write(text: string, style: TextStyle, place: TextPlace = fullWidth): void {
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

  #lineOn(page: BookSurface, { place, style, text, y }: PlacedLine): void {
    const free = place.width - this.widthOf(text, style);
    this.#draw(page, text, { style, x: place.x + free * shareBefore(place.align), y });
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

export async function createdWriter(): Promise<BookWriter> {
  return new BookWriter(await createdPdfPress());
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

type PlacedLine = { place: TextPlace; style: TextStyle; text: string; y: number };

type TurnedLine = { angle: number; style: TextStyle; x: number; y: number };
