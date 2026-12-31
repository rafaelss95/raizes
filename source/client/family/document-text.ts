import type {
  DocumentLine,
  FamilyDocument,
  TodaySentence,
} from '#source/client/family/family-types';

export enum TextPart {
  SUMMARY = 'summary',
  TODAY = 'today',
  TRANSCRIPTION = 'transcription',
}

const EDGE_PATTERN = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;
const END_PATTERN = /\s*$/u;
const JOINING_MARK = '~';
const LINE_SEPARATOR = '\n';
const PERSON_PATTERN = /\[([^|\]]+)\|(\w+)\]/gu;
const START_PATTERN = /^\s*/u;
const WORD_END_PATTERN = /[\p{L}\p{N}]$/u;
const WORD_SEPARATOR = ' ';
const WORD_START_PATTERN = /^[\p{L}\p{N}]/u;
const textParts = Object.values(TextPart);

export function documentText(familyDocument: FamilyDocument, part: TextPart): string {
  switch (part) {
    case TextPart.SUMMARY:
      return familyDocument.modernText;
    case TextPart.TODAY:
      return todaySentences(familyDocument)
        .map(({ text }) => text)
        .join(LINE_SEPARATOR);
    case TextPart.TRANSCRIPTION:
      return linesOf(familyDocument)
        .map((line) => shownLine(line))
        .join(LINE_SEPARATOR);
  }
}

export function hasSameLines(one: string, other: string): boolean {
  return one.split(LINE_SEPARATOR).length === other.split(LINE_SEPARATOR).length;
}

export function textPartOrNull(text: unknown): TextPart | null {
  return textParts.find((part) => part === text) ?? null;
}

export function withDocumentText(
  familyDocument: FamilyDocument,
  part: TextPart,
  newText: string,
): FamilyDocument {
  const text = withEdgesOf(documentText(familyDocument, part), newText);
  switch (part) {
    case TextPart.SUMMARY:
      return withSummary(familyDocument, newText);
    case TextPart.TODAY:
      return hasSameLines(documentText(familyDocument, part), text)
        ? withToday(familyDocument, text.split(LINE_SEPARATOR))
        : familyDocument;
    case TextPart.TRANSCRIPTION:
      return hasSameLines(documentText(familyDocument, part), text)
        ? withLines(familyDocument, text.split(LINE_SEPARATOR))
        : familyDocument;
  }
}

function linesOf({ passages }: FamilyDocument): ReadonlyArray<DocumentLine> {
  return passages.flatMap(({ lines }) => lines);
}

function newNameOf({ name, start }: NamePlace, line: string, text: string): ExpectedName {
  const oldWords = line.split(WORD_SEPARATOR);
  const newWords = text.split(WORD_SEPARATOR);
  const first = start.split(WORD_SEPARATOR).length - 1;
  const last = first + name.split(WORD_SEPARATOR).length;
  return oldWords.length === newWords.length
    ? {
        expectedPlace: newWords.slice(0, first).join(WORD_SEPARATOR).length,
        name: newWords.slice(first, last).join(WORD_SEPARATOR).replaceAll(EDGE_PATTERN, ''),
      }
    : { expectedPlace: start.length, name };
}

function placesOfName(text: string, name: string): ReadonlyArray<number> {
  const places: number[] = [];
  let place = name.length === 0 ? -1 : text.indexOf(name);
  while (place !== -1) {
    const isInsideWord =
      WORD_END_PATTERN.test(text.slice(0, place)) ||
      WORD_START_PATTERN.test(text.slice(place + name.length));
    if (!isInsideWord) {
      places.push(place);
    }
    place = text.indexOf(name, place + 1);
  }
  return places;
}

function shownLine({ text }: DocumentLine): string {
  const plain = withoutMarks(text);
  return plain.endsWith(JOINING_MARK) ? plain.slice(0, -JOINING_MARK.length) : plain;
}

function todaySentences({ todayText }: FamilyDocument): ReadonlyArray<TodaySentence> {
  return todayText?.sentences ?? [];
}

function withEdgesOf(original: string, text: string): string {
  const [start = ''] = START_PATTERN.exec(original) ?? [];
  const [end = ''] = END_PATTERN.exec(original) ?? [];
  return `${start}${text.trim()}${end}`;
}

function withLines(familyDocument: FamilyDocument, texts: ReadonlyArray<string>): FamilyDocument {
  const remaining = [...texts];
  const passages = familyDocument.passages.map((passage) => ({
    ...passage,
    lines: passage.lines.map((line) => ({
      ...line,
      text: writtenLine(line, remaining.shift() ?? ''),
    })),
  }));
  return { ...familyDocument, passages };
}

function withoutMarks(text: string): string {
  return text.replaceAll(PERSON_PATTERN, '$1');
}

function withSummary(familyDocument: FamilyDocument, modernText: string): FamilyDocument {
  const { summaryLinks } = familyDocument;
  return {
    ...familyDocument,
    modernText,
    ...(summaryLinks != null && {
      summaryLinks: summaryLinks.filter(({ text }) => modernText.includes(text)),
    }),
  };
}

function withToday(familyDocument: FamilyDocument, texts: ReadonlyArray<string>): FamilyDocument {
  const remaining = [...texts];
  const sentences = todaySentences(familyDocument).map(({ places }) => ({
    places,
    text: remaining.shift() ?? '',
  }));
  return { ...familyDocument, todayText: { ...familyDocument.todayText, sentences } };
}

function nearestPlace(
  places: ReadonlyArray<number>,
  expectedPlace: number,
  firstPlace: number,
): number | undefined {
  return places
    .filter((place) => place >= firstPlace)
    .toSorted((one, other) => Math.abs(one - expectedPlace) - Math.abs(other - expectedPlace))
    .at(0);
}

function writtenLine(line: DocumentLine, text: string): string {
  const shown = shownLine(line);
  if (shown === text) {
    return line.text;
  }
  let written = '';
  let writtenLength = 0;
  for (const match of line.text.matchAll(PERSON_PATTERN)) {
    const [, name = '', id = ''] = match;
    const { index } = match;
    const start = withoutMarks(line.text.slice(0, index));
    const { expectedPlace, name: newName } = newNameOf({ name, start }, shown, text);
    const place = nearestPlace(placesOfName(text, newName), expectedPlace, writtenLength);
    if (place == null) {
      continue;
    }
    written += `${text.slice(writtenLength, place)}[${newName}|${id}]`;
    writtenLength = place + newName.length;
  }
  return `${written}${text.slice(writtenLength)}${line.text.endsWith(JOINING_MARK) ? JOINING_MARK : ''}`;
}

type ExpectedName = { expectedPlace: number; name: string };

type NamePlace = { name: string; start: string };
