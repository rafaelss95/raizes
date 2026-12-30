import type { PDFDocument, PDFFont, PDFPage } from 'pdf-lib';
import { degrees, PDFDocument as PortableDocument, rgb, StandardFonts } from 'pdf-lib';
import type { TextPlace, TextStyle } from '#source/client/scenes/book/book-types';
import {
  bookColors,
  BookFont,
  CONTENT_WIDTH_IN_POINTS,
  pageSize,
  TextAlign,
  textStyles,
} from '#source/client/scenes/book/book-types';

const CHANNEL_PATTERN = /([\da-f])([\da-f])/gu;
const HEXADECIMAL_DIGITS = '0123456789abcdef';
const MAXIMUM_CHANNEL = 255;
const UNKNOWN_CHARACTER = '?';
const fullWidth: TextPlace = { width: CONTENT_WIDTH_IN_POINTS, x: pageSize.side };

export class BookWriter {
  readonly document: PDFDocument;
  readonly #fonts: BookFonts;
  readonly #mentions = new Map<string, Set<number>>();
  readonly #pages: BookPage[] = [];
  #top = pageSize.top;

  constructor(document: PDFDocument, fonts: BookFonts) {
    this.document = document;
    this.#fonts = fonts;
  }

  get pageNumber(): number {
    return this.#pages.length;
  }

  get top(): number {
    return this.#top;
  }

  circle(x: number, y: number, radius: number, look: ShapeLook): void {
    this.#page().drawEllipse({
      x,
      xScale: radius,
      y: pageSize.height - y,
      yScale: radius,
      ...shapeOptions(look),
    });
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
    this.document.setTitle(title);
    this.document.setLanguage('pt-BR');
    return this.document.save();
  }

  async image(bytes: ArrayBuffer, area: ImageArea): Promise<void> {
    const image = await this.document.embedJpg(bytes);
    const scale = Math.min(area.width / image.width, area.height / image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    this.#page().drawImage(image, {
      height,
      width,
      x: area.x + (area.width - width) / 2,
      y: pageSize.height - area.y - height,
    });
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
    this.#page().drawSvgPath(data, { x: 0, y: pageSize.height, ...shapeOptions(look) });
  }

  rectangle(area: ImageArea, look: ShapeLook): void {
    const { height, width, x, y } = area;
    this.#page().drawRectangle({
      height,
      width,
      x,
      y: pageSize.height - y - height,
      ...shapeOptions(look),
    });
  }

  room(height: number): void {
    if (this.#top + height > pageSize.height - pageSize.bottom) {
      this.startPage();
    }
  }

  rule(): void {
    this.#page().drawLine({
      color: colorOf(bookColors.rule),
      end: { x: pageSize.width - pageSize.side, y: pageSize.height - this.#top },
      start: { x: pageSize.side, y: pageSize.height - this.#top },
      thickness: 0.6,
    });
  }

  skip(height: number): void {
    this.#top += height;
  }

  startPage(background = bookColors.paper, footer: string | null = bookColors.soft): void {
    const page = this.document.addPage([pageSize.width, pageSize.height]);
    page.drawRectangle({
      color: colorOf(background),
      height: pageSize.height,
      width: pageSize.width,
      x: 0,
      y: 0,
    });
    this.#pages.push({ footer, page });
    this.#top = pageSize.top;
  }

  turnedLine(text: string, line: TurnedLine): void {
    const { angle, style, x, y } = line;
    const half = this.widthOf(text, style) / 2;
    const shift = style.size * 0.34;
    this.#page().drawText(this.#printable(text, style.font), {
      color: colorOf(style.color),
      font: this.#fonts[style.font].font,
      rotate: degrees((-angle * 180) / Math.PI),
      size: style.size,
      x: x - half * Math.cos(angle) - shift * Math.sin(angle),
      y: pageSize.height - (y - half * Math.sin(angle) + shift * Math.cos(angle)),
    });
  }

  widthOf(text: string, { font, size }: WrittenSize): number {
    return this.#fonts[font].font.widthOfTextAtSize(this.#printable(text, font), size);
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

  #draw(page: PDFPage, text: string, { style, x, y }: DrawnText): void {
    page.drawText(this.#printable(text, style.font), {
      color: colorOf(style.color),
      font: this.#fonts[style.font].font,
      size: style.size,
      x,
      y: pageSize.height - y,
    });
  }

  #lineOn(page: PDFPage, { place, style, text, y }: PlacedLine): void {
    const free = place.width - this.widthOf(text, style);
    this.#draw(page, text, { style, x: place.x + free * shareBefore(place.align), y });
  }

  #page(): PDFPage {
    if (this.#pages.length === 0) {
      this.startPage();
    }
    return this.#pages.at(-1)?.page ?? this.document.addPage();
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

  #printable(text: string, font: BookFont): string {
    const { characters } = this.#fonts[font];
    return Array.from(text.normalize('NFC'), (character) => {
      const isKnown = characters.has(character.codePointAt(0) ?? 0);
      return isKnown ? character : UNKNOWN_CHARACTER;
    }).join('');
  }
}

export async function createdWriter(): Promise<BookWriter> {
  const document = await PortableDocument.create();
  const [bold, italic, regular] = await Promise.all([
    document.embedFont(StandardFonts.TimesRomanBold),
    document.embedFont(StandardFonts.TimesRomanItalic),
    document.embedFont(StandardFonts.TimesRoman),
  ]);
  return new BookWriter(document, {
    [BookFont.BOLD]: bookFont(bold),
    [BookFont.ITALIC]: bookFont(italic),
    [BookFont.REGULAR]: bookFont(regular),
  });
}

function bookFont(font: PDFFont): EmbeddedFont {
  return { characters: new Set(font.getCharacterSet()), font };
}

function colorOf(text: string): ReturnType<typeof rgb> {
  const [red = 0, green = 0, blue = 0] = [...text.matchAll(CHANNEL_PATTERN)].map(
    ([, high = '', low = '']) =>
      (HEXADECIMAL_DIGITS.indexOf(high) * HEXADECIMAL_DIGITS.length +
        HEXADECIMAL_DIGITS.indexOf(low)) /
      MAXIMUM_CHANNEL,
  );
  return rgb(red, green, blue);
}

function shapeOptions({ border, borderWidth = 0.8, fill, opacity = 1 }: ShapeLook): ShapeOptions {
  return {
    ...(border != null && { borderColor: colorOf(border), borderWidth }),
    ...(fill != null && { color: colorOf(fill), opacity }),
  };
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

type BookFonts = Record<BookFont, EmbeddedFont>;

type BookPage = { footer: string | null; page: PDFPage };

type DrawnText = { style: TextStyle; x: number; y: number };

type EmbeddedFont = { characters: ReadonlySet<number>; font: PDFFont };

export type ImageArea = { height: number; width: number; x: number; y: number };

type PlacedLine = { place: TextPlace; style: TextStyle; text: string; y: number };

type ShapeLook = { border?: string; borderWidth?: number; fill?: string; opacity?: number };

type ShapeOptions = {
  borderColor?: ReturnType<typeof rgb>;
  borderWidth?: number;
  color?: ReturnType<typeof rgb>;
  opacity?: number;
};

type TurnedLine = { angle: number; style: TextStyle; x: number; y: number };

type WrittenSize = { font: BookFont; size: number };
