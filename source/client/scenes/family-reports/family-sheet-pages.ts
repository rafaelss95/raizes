import type { TextPlace, TextStyle } from '#source/client/scenes/book/book-types';
import type { BookWriter } from '#source/client/scenes/book/book-writer';
import type {
  SheetChild,
  SheetContents,
  SheetDocument,
} from '#source/client/scenes/family-reports/sheet-contents';
import {
  bookColors,
  BookFont,
  printedPageSize,
  textStyles,
} from '#source/client/scenes/book/book-types';
import { createdWriter } from '#source/client/scenes/book/book-writer';
import { scaledStyle, writeCells } from '#source/client/scenes/family-reports/report-cells';
import { sheetRows } from '#source/client/scenes/family-reports/sheet-contents';
import {
  familySheetTexts,
  nameWithYears,
  weakParentsText,
} from '#source/client/texts/family-reports-texts';

const COLUMN_COUNT = 2;
const MEDIUM_SCALE = 0.92;
const SECTION_ROOM = 54;
const SMALL_SCALE = 0.84;
const columns = { gap: 16, label: 86, number: 20 };
const gaps = { heading: 10, row: 3, rule: 2, section: 4 };
const scales = [1, MEDIUM_SCALE, SMALL_SCALE] as const;
const { side } = printedPageSize;
const CONTENT_WIDTH_IN_POINTS = printedPageSize.width - side - side;
const styles = {
  heading: { ...textStyles.heading, lineHeight: 25, size: 20 },
  label: { ...textStyles.label, lineHeight: 14, size: 9.5 },
  name: { ...textStyles.body, font: BookFont.BOLD, lineHeight: 14, size: 11 },
  section: textStyles.section,
  source: { ...textStyles.origin, lineHeight: 10.5, size: 8 },
  text: { ...textStyles.body, lineHeight: 14, size: 10.5 },
  warning: { ...textStyles.caption, color: bookColors.doubt, lineHeight: 12, size: 9.5 },
};

export async function familySheetPdf(contents: SheetContents, title: string): Promise<Uint8Array> {
  let writer = await writtenSheet(contents, title, 1);
  for (const scale of scales.slice(1)) {
    if (writer.pageNumber === 1) {
      break;
    }
    writer = await writtenSheet(contents, title, scale);
  }
  return writer.finish(title);
}

function columnPlaces(count: number, start: number): ReadonlyArray<TextPlace> {
  const free = CONTENT_WIDTH_IN_POINTS - start - columns.gap * (count - 1);
  const width = free / count;
  return Array.from({ length: count }, (_empty, index) => ({
    width,
    x: side + start + index * (width + columns.gap),
  }));
}

function scaledStyles(scale: number): SheetStyles {
  return {
    heading: scaledStyle(styles.heading, scale),
    label: scaledStyle(styles.label, scale),
    name: scaledStyle(styles.name, scale),
    section: scaledStyle(styles.section, scale),
    source: scaledStyle(styles.source, scale),
    text: scaledStyle(styles.text, scale),
    warning: scaledStyle(styles.warning, scale),
  };
}

function writeChild(
  writer: BookWriter,
  { name, unions, weakLevel, years }: SheetChild,
  place: number,
  look: SheetStyles,
): void {
  const [nameColumn, unionColumn] = columnPlaces(COLUMN_COUNT, columns.number);
  if (nameColumn == null || unionColumn == null) {
    return;
  }
  writeCells(writer, [
    {
      blocks: [{ style: look.label, text: String(place) }],
      place: { width: columns.number, x: side },
    },
    {
      blocks: [
        { style: look.name, text: nameWithYears(name, years) },
        weakLevel == null ? [] : { style: look.warning, text: weakParentsText(weakLevel, null) },
      ].flat(),
      place: nameColumn,
    },
    { blocks: unions.map((text) => ({ style: look.text, text })), place: unionColumn },
  ]);
  writer.skip(gaps.row);
}

function writeDocuments(
  writer: BookWriter,
  documents: ReadonlyArray<SheetDocument>,
  look: SheetStyles,
): void {
  const places = columnPlaces(COLUMN_COUNT, 0);
  for (let start = 0; start < documents.length; start += places.length) {
    const row = documents.slice(start, start + places.length);
    writeCells(
      writer,
      places.flatMap((place, index) => {
        const document = row[index];
        return document == null
          ? []
          : [
              {
                blocks: [
                  { style: look.text, text: document.title },
                  document.sourceLines.map((text) => ({ style: look.source, text })),
                ].flat(),
                place,
              },
            ];
      }),
    );
    writer.skip(gaps.section);
  }
}

function writePeople(writer: BookWriter, { people }: SheetContents, look: SheetStyles): void {
  const places = columnPlaces(people.length, columns.label);
  const rows = [
    { label: '', style: look.name, texts: people.map(({ name }) => name) },
    ...sheetRows.map(({ label, row }) => ({
      label,
      style: look.text,
      texts: people.map(({ facts }) => facts[row]),
    })),
  ];
  for (const { label, style, texts } of rows) {
    if (texts.every((text) => text.length === 0)) {
      continue;
    }
    writeCells(writer, [
      { blocks: [{ style: look.label, text: label }], place: { width: columns.label, x: side } },
      ...places.map((place, index) => ({ blocks: [{ style, text: texts[index] ?? '' }], place })),
    ]);
    writer.skip(gaps.rule);
    writer.rule();
    writer.skip(gaps.row);
  }
}

function writeSection(writer: BookWriter, title: string, look: SheetStyles): void {
  writer.skip(look.section.size);
  writer.room(SECTION_ROOM);
  writer.write(title, look.section);
  writer.rule();
  writer.skip(gaps.section);
}

async function writtenSheet(
  contents: SheetContents,
  title: string,
  scale: number,
): Promise<BookWriter> {
  const { children, documents, union } = contents;
  const look = scaledStyles(scale);
  const writer = await createdWriter(printedPageSize);
  writer.startPage();
  writer.write(title, look.heading);
  writer.skip(gaps.heading);
  writePeople(writer, contents, look);
  if (union != null) {
    writeCells(writer, [
      {
        blocks: [{ style: look.label, text: union.label }],
        place: { width: columns.label, x: side },
      },
      {
        blocks: [{ style: look.text, text: union.text }],
        place: { width: CONTENT_WIDTH_IN_POINTS - columns.label, x: side + columns.label },
      },
    ]);
  }
  writeSection(writer, familySheetTexts.children, look);
  if (children.length === 0) {
    writer.write(familySheetTexts.childless, look.text);
  }
  for (const [index, child] of children.entries()) {
    writeChild(writer, child, index + 1, look);
  }
  writeSection(writer, familySheetTexts.documents, look);
  if (documents.length === 0) {
    writer.write(familySheetTexts.undocumented, look.text);
  }
  writeDocuments(writer, documents, look);
  return writer;
}

type SheetStyles = Record<keyof typeof styles, TextStyle>;
