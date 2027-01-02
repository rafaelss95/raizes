import type { PDFDocument, PDFPage } from '@cantoo/pdf-lib';
import { degrees, rgb } from '@cantoo/pdf-lib';
import type { Point } from '#source/client/motion/curves';
import type {
  BookSurface,
  Drawing,
  ImageArea,
  PressedText,
  ShapeLook,
} from '#source/client/scenes/book/book-press';
import type { TypeMetrics } from '#source/client/scenes/book/type-metrics';
import { jpegOf, loadedSource, photoJpeg } from '#source/client/scenes/book/book-pictures';

const CHANNEL_PATTERN = /([\da-f])([\da-f])/gu;
const HEXADECIMAL_DIGITS = '0123456789abcdef';
const MAXIMUM_CHANNEL = 255;
const OPAQUE = 1;

export class PdfSurface implements BookSurface {
  readonly #document: PDFDocument;
  readonly #metrics: TypeMetrics;
  readonly #page: PDFPage;

  constructor(document: PDFDocument, page: PDFPage, metrics: TypeMetrics) {
    this.#document = document;
    this.#metrics = metrics;
    this.#page = page;
  }

  ellipse({ x, y }: Point, radius: number, look: ShapeLook): void {
    this.#page.drawEllipse({
      x,
      xScale: radius,
      y: this.#page.getHeight() - y,
      yScale: radius,
      ...shapeOptions(look),
    });
  }

  line(start: Point, end: Point, color: string): void {
    this.#page.drawLine({
      color: colorOf(color),
      end: { x: end.x, y: this.#page.getHeight() - end.y },
      start: { x: start.x, y: this.#page.getHeight() - start.y },
      thickness: 0.6,
    });
  }

  path(data: string, look: ShapeLook): void {
    this.#page.drawSvgPath(data, { x: 0, y: this.#page.getHeight(), ...shapeOptions(look) });
  }

  async photo(file: string, area: ImageArea, writeMissing: () => void): Promise<boolean> {
    const source = await loadedSource(file);
    const bytes = source == null ? null : await photoJpeg(source);
    if (bytes == null) {
      writeMissing();
      return false;
    }
    await this.#place(bytes, area);
    return true;
  }

  async picture({ draw, scale }: Drawing, area: ImageArea): Promise<void> {
    const size = { height: area.height * scale, width: area.width * scale };
    await this.#place(await jpegOf(size, draw), area);
  }

  rectangle({ height, width, x, y }: ImageArea, look: ShapeLook): void {
    this.#page.drawRectangle({
      height,
      width,
      x,
      y: this.#page.getHeight() - y - height,
      ...shapeOptions(look),
    });
  }

  text(text: string, { angle = 0, color, font, size, x, y }: PressedText): void {
    this.#page.drawText(text, {
      color: colorOf(color),
      font: this.#metrics.fonts[font],
      rotate: degrees((-angle * 180) / Math.PI),
      size,
      x,
      y: this.#page.getHeight() - y,
    });
  }

  async #place(bytes: ArrayBuffer, area: ImageArea): Promise<void> {
    const image = await this.#document.embedJpg(bytes);
    const scale = Math.min(area.width / image.width, area.height / image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    this.#page.drawImage(image, {
      height,
      width,
      x: area.x + (area.width - width) / 2,
      y: this.#page.getHeight() - area.y - height,
    });
  }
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

function shapeOptions({
  border,
  borderWidth = 0.8,
  fill,
  opacity = OPAQUE,
}: ShapeLook): ShapeOptions {
  return {
    ...(border != null && { borderColor: colorOf(border), borderWidth }),
    ...(fill != null && { color: colorOf(fill), ...(opacity < OPAQUE && { opacity }) }),
  };
}

type ShapeOptions = {
  borderColor?: ReturnType<typeof rgb>;
  borderWidth?: number;
  color?: ReturnType<typeof rgb>;
  opacity?: number;
};
