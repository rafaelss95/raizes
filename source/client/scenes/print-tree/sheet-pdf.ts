import type { Color, PDFPage } from '@cantoo/pdf-lib';
import { LineJoinStyle, PDFDocument, rgb, setLineJoin } from '@cantoo/pdf-lib';
import { hexadecimalFrom } from '@rafaelss95/toolkit/parsed-number';
import type {
  PrintPaper,
  PrintShape,
  PrintSheet,
} from '#source/client/scenes/print-tree/print-types';
import { CUT_MILLIMETERS } from '#source/client/scenes/print-tree/print-paper';

const OPAQUE = 1;
const POINTS_PER_MILLIMETER = 72 / 25.4;

export async function printedSheet(
  sheet: PrintSheet,
  { paperWidth, title }: PrintPaper,
): Promise<Uint8Array<ArrayBuffer>> {
  const document = await PDFDocument.create();
  const scale = (paperWidth / sheet.width) * POINTS_PER_MILLIMETER;
  const bleed = CUT_MILLIMETERS * POINTS_PER_MILLIMETER;
  const width = sheet.width * scale;
  const height = sheet.height * scale;
  const page = document.addPage([width + bleed * 2, height + bleed * 2]);
  page.setBleedBox(0, 0, width + bleed * 2, height + bleed * 2);
  page.setTrimBox(bleed, bleed, width, height);
  page.drawRectangle({
    color: colorOf(sheet.background),
    height: page.getHeight(),
    width: page.getWidth(),
    x: 0,
    y: 0,
  });
  page.pushOperators(setLineJoin(LineJoinStyle.Round));
  for (const shape of sheet.shapes) {
    drawShape(page, shape, { left: bleed, scale, top: page.getHeight() - bleed });
  }
  document.setTitle(title);
  document.setLanguage('pt-BR');
  return new Uint8Array(await document.save());
}

function colorOf(text: string): Color {
  const part = (start: number): number => hexadecimalFrom(text.slice(start, start + 2)) / 255;
  return rgb(part(1), part(3), part(5));
}

function drawShape(page: PDFPage, shape: PrintShape, { left, scale, top }: PageFrame): void {
  const { dash = [], fill, opacity = OPAQUE, path, stroke, width = 1 } = shape;
  const { place = { scale: 1, x: 0, y: 0 } } = shape;
  if (path.length === 0) {
    return;
  }
  page.drawSvgPath(path, {
    borderDashArray: [...dash],
    scale: scale * place.scale,
    x: left + place.x * scale,
    y: top - place.y * scale,
    ...(opacity < OPAQUE && { borderOpacity: opacity, opacity }),
    ...(fill != null && { color: colorOf(fill) }),
    ...(stroke != null && { borderColor: colorOf(stroke), borderWidth: width }),
  });
}

type PageFrame = { left: number; scale: number; top: number };
