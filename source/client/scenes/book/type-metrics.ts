import type { PDFDocument, PDFFont } from '@cantoo/pdf-lib';
import { StandardFonts } from '@cantoo/pdf-lib';
import type { WrittenSize } from '#source/client/scenes/book/book-press';
import { BookFont } from '#source/client/scenes/book/book-types';

const UNKNOWN_CHARACTER = '?';

export class TypeMetrics {
  readonly fonts: Record<BookFont, PDFFont>;
  readonly #characters: Record<BookFont, ReadonlySet<number>>;
  readonly #widths = new Map<string, number>();

  constructor(fonts: Record<BookFont, PDFFont>) {
    this.fonts = fonts;
    this.#characters = {
      [BookFont.BOLD]: new Set(fonts[BookFont.BOLD].getCharacterSet()),
      [BookFont.ITALIC]: new Set(fonts[BookFont.ITALIC].getCharacterSet()),
      [BookFont.REGULAR]: new Set(fonts[BookFont.REGULAR].getCharacterSet()),
    };
  }

  printable(text: string, font: BookFont): string {
    const characters = this.#characters[font];
    let printed = '';
    for (const character of text.normalize('NFC')) {
      const isKnown = characters.has(character.codePointAt(0) ?? 0);
      printed += isKnown ? character : UNKNOWN_CHARACTER;
    }
    return printed;
  }

  widthOf(text: string, { font, size }: WrittenSize): number {
    const key = `${font} ${text}`;
    const width =
      this.#widths.get(key) ?? this.fonts[font].widthOfTextAtSize(this.printable(text, font), 1);
    this.#widths.set(key, width);
    return width * size;
  }
}

export async function typeMetricsOf(document: PDFDocument): Promise<TypeMetrics> {
  const [bold, italic, regular] = await Promise.all([
    document.embedFont(StandardFonts.TimesRomanBold),
    document.embedFont(StandardFonts.TimesRomanItalic),
    document.embedFont(StandardFonts.TimesRoman),
  ]);
  return new TypeMetrics({
    [BookFont.BOLD]: bold,
    [BookFont.ITALIC]: italic,
    [BookFont.REGULAR]: regular,
  });
}
