import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import sharp from 'sharp';
import { PHOTO_SIDE_IN_PIXELS } from '#source/infrastructure/wire-format';
import {
  screenDocuments,
  SHEET_HEIGHT_IN_PIXELS,
  SHEET_WIDTH_IN_PIXELS,
} from '#tests/screens/screen-documents';

const EDGES_IN_PIXELS = 60;
const HALVES = 2;
const GOLD = '#ffe2a0';
const INK = '#4a3423';
const LETTER_STEP = 14;
const PAPER = '#ead9b4';
const NAME_PATTERN = /^\/documents\/(?<id>doc-\d+)-(?<part>ink|strip)-(?<line>\d+)\.webp$/u;
const PICTURE_PATTERN = /^\/documents\/(?<id>doc-\d+)(?<thumbnail>-thumb)?\.webp$/u;
const THUMBNAIL_WIDTH_IN_PIXELS = 320;
const WAVE_HEIGHT_IN_PIXELS = 16;

export function personPhoto(color: string): Promise<Buffer> {
  const side = String(PHOTO_SIDE_IN_PIXELS);
  const drawing = `<svg xmlns="http://www.w3.org/2000/svg" width="${side}" height="${side}"><rect width="100%" height="100%" fill="${color}"/><circle cx="50%" cy="40%" r="22%" fill="#f2d3b3"/><ellipse cx="50%" cy="98%" rx="38%" ry="34%" fill="#2f4858"/></svg>`;
  return sharp(Buffer.from(drawing)).jpeg().toBuffer();
}

export function sheetPicture(pathname: string): Promise<Buffer | null> {
  const name = NAME_PATTERN.exec(pathname)?.groups;
  if (name != null) {
    return namePicture(name);
  }
  const { id, thumbnail } = PICTURE_PATTERN.exec(pathname)?.groups ?? {};
  const lines = id == null ? null : linesOn(id);
  if (lines == null) {
    return Promise.resolve(null);
  }
  const picture = sharp(Buffer.from(sheetDrawing(lines)));
  return (thumbnail == null ? picture : picture.resize(THUMBNAIL_WIDTH_IN_PIXELS))
    .webp()
    .toBuffer();
}

function namePicture({
  id = '',
  line = '',
  part,
}: Readonly<Record<string, string>>): Promise<Buffer | null> {
  const lines = linesOn(id) ?? [];
  const written = lines[numberFrom(line) - 1];
  if (written == null) {
    return Promise.resolve(null);
  }
  const [left, top, bottom] = written.box;
  const isInk = part === 'ink';
  const margin = isInk ? 0 : bottom - top;
  return sharp(Buffer.from(isInk ? inkDrawing(written) : sheetDrawing(lines)))
    .extract({
      height: bottom - top + HALVES * margin,
      left: left - LETTER_STEP,
      top: top - margin,
      width: 480,
    })
    .webp()
    .toBuffer();
}

function inkDrawing(line: WrittenLine): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${String(SHEET_WIDTH_IN_PIXELS)}" height="${String(SHEET_HEIGHT_IN_PIXELS)}">${strokeOf(line, GOLD)}</svg>`;
}

function linesOn(id: string): ReadonlyArray<WrittenLine> | null {
  for (const { passages, sheets } of screenDocuments) {
    const sheet = sheets.findIndex(({ file }) => file === `documents/${id}.webp`);
    if (sheet !== -1) {
      return passages.flatMap((passage) => (passage.sheet === sheet ? passage.lines : []));
    }
  }
  return null;
}

function sheetDrawing(lines: ReadonlyArray<WrittenLine>): string {
  const strokes = lines.map((line) => strokeOf(line, INK));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${String(SHEET_WIDTH_IN_PIXELS)}" height="${String(SHEET_HEIGHT_IN_PIXELS)}"><rect width="100%" height="100%" fill="${PAPER}"/><rect x="30" y="30" width="${String(SHEET_WIDTH_IN_PIXELS - EDGES_IN_PIXELS)}" height="${String(SHEET_HEIGHT_IN_PIXELS - EDGES_IN_PIXELS)}" fill="none" stroke="#c9b27d" stroke-width="6"/>${strokes.join('')}</svg>`;
}

function strokeOf({ box: [left, top, bottom], text }: WrittenLine, color: string): string {
  const middle = (top + bottom) / HALVES;
  const waves = Array.from(text, (letter, index) => {
    const height =
      letter === ' '
        ? 0
        : ((letter.codePointAt(0) ?? 0) % WAVE_HEIGHT_IN_PIXELS) - WAVE_HEIGHT_IN_PIXELS / HALVES;
    return `L${String(left + index * LETTER_STEP)},${String(middle + height)}`;
  });
  return `<path d="M${String(left)},${String(middle)}${waves.join('')}" fill="none" stroke="${color}" stroke-width="4"/>`;
}

type WrittenLine = (typeof screenDocuments)[number]['passages'][number]['lines'][number];
