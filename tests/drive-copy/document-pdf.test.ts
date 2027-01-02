import { PDFDocument } from '@cantoo/pdf-lib';
import { expect, test } from 'vitest';
import { documentPdf } from '#source/drive-copy/document-pdf';
import { tinyJpeg } from '#tests/support/tiny-jpeg';

test('gives each picture a page of its own shape, without a border', async () => {
  const picture = new Uint8Array(await tinyJpeg().arrayBuffer());
  const pictures = [picture, picture];
  const pdf = await PDFDocument.load(await documentPdf(pictures));
  const image = await pdf.embedJpg(picture);
  const pages = pdf.getPages();
  expect(pages).toHaveLength(pictures.length);
  for (const page of pages) {
    expect(page.getWidth() / page.getHeight()).toBeCloseTo(image.width / image.height);
  }
});
