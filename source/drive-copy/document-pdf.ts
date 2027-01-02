import { PDFDocument } from '@cantoo/pdf-lib';

const LONGEST_SIDE_IN_POINTS = 842;

export async function documentPdf(pictures: ReadonlyArray<Uint8Array>): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  for (const picture of pictures) {
    const image = await pdf.embedJpg(picture);
    const size = image.scale(LONGEST_SIDE_IN_POINTS / Math.max(image.height, image.width));
    pdf.addPage([size.width, size.height]).drawImage(image, size);
  }
  return pdf.save();
}
