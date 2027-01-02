import type { PDFDocument } from '@cantoo/pdf-lib';
import { PDFDocument as PortableDocument } from '@cantoo/pdf-lib';
import type { BookPress, BookSurface } from '#source/client/scenes/book/book-press';
import type { PageSize } from '#source/client/scenes/book/book-types';
import type { TypeMetrics } from '#source/client/scenes/book/type-metrics';
import { pageSize } from '#source/client/scenes/book/book-types';
import { PdfSurface } from '#source/client/scenes/book/pdf-surface';
import { typeMetricsOf } from '#source/client/scenes/book/type-metrics';

export class PdfPress implements BookPress {
  readonly metrics: TypeMetrics;
  readonly paper: PageSize;
  readonly #document: PDFDocument;

  constructor(document: PDFDocument, metrics: TypeMetrics, paper: PageSize) {
    this.metrics = metrics;
    this.paper = paper;
    this.#document = document;
  }

  addPage(background: string): BookSurface {
    const page = this.#document.addPage([this.paper.width, this.paper.height]);
    const surface = new PdfSurface(this.#document, page, this.metrics);
    surface.rectangle({ ...this.paper, x: 0, y: 0 }, { fill: background });
    return surface;
  }

  finish(title: string, origins: ReadonlyArray<string>): Promise<Uint8Array> {
    this.#document.setTitle(title);
    this.#document.setSubject(origins.join('\n'));
    this.#document.setLanguage('pt-BR');
    return this.#document.save();
  }
}

export async function createdPdfPress(paper = pageSize): Promise<PdfPress> {
  const document = await PortableDocument.create();
  return new PdfPress(document, await typeMetricsOf(document), paper);
}
