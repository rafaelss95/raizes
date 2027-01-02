import type { PDFDocument } from '@cantoo/pdf-lib';
import { PDFDocument as PortableDocument } from '@cantoo/pdf-lib';
import type { BookPress, BookSurface } from '#source/client/scenes/book/book-press';
import type { TypeMetrics } from '#source/client/scenes/book/type-metrics';
import { bookColors, pageSize } from '#source/client/scenes/book/book-types';
import { SamplePage } from '#source/client/scenes/book/sample-page';
import { typeMetricsOf } from '#source/client/scenes/book/type-metrics';

const shared: SharedMetrics = { metrics: null };

export class SamplePress implements BookPress {
  readonly metrics: TypeMetrics;
  readonly pages: SamplePage[] = [];
  readonly paper = pageSize;

  constructor(metrics: TypeMetrics) {
    this.metrics = metrics;
  }

  addPage(background: string): BookSurface {
    const page = new SamplePage(background === bookColors.paper);
    page.rectangle({ ...pageSize, x: 0, y: 0 }, { fill: background });
    this.pages.push(page);
    return page;
  }

  finish(): Promise<Uint8Array> {
    return Promise.resolve(new Uint8Array());
  }
}

export async function createdSamplePress(): Promise<SamplePress> {
  shared.metrics ??= sharedMetrics(PortableDocument.create());
  return new SamplePress(await shared.metrics);
}

async function sharedMetrics(creation: Promise<PDFDocument>): Promise<TypeMetrics> {
  return typeMetricsOf(await creation);
}

type SharedMetrics = { metrics: Promise<TypeMetrics> | null };
