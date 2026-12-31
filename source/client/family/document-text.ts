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
const JOINING_MARK = '~';
const LINE_SEPARATOR = '\n';
const PERSON_PATTERN = /\[([^|\]]+)\|(\w+)\]/gu;
const WORD_SEPARATOR = ' ';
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
  text: string,
): FamilyDocument {
  switch (part) {
    case TextPart.SUMMARY:
      return withSummary(familyDocument, text);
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

function newNameOf({ name, start }: NamePlace, line: string, text: string): string {
  const oldWords = line.split(WORD_SEPARATOR);
  const newWords = text.split(WORD_SEPARATOR);
  const first = start.split(WORD_SEPARATOR).length - 1;
  const last = first + name.split(WORD_SEPARATOR).length;
  return oldWords.length === newWords.length
    ? newWords.slice(first, last).join(WORD_SEPARATOR).replaceAll(EDGE_PATTERN, '')
    : name;
}

function shownLine({ text }: DocumentLine): string {
  const plain = withoutMarks(text);
  return plain.endsWith(JOINING_MARK) ? plain.slice(0, -JOINING_MARK.length) : plain;
}

function todaySentences({ todayText }: FamilyDocument): ReadonlyArray<TodaySentence> {
  return todayText?.sentences ?? [];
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

function writtenLine(line: DocumentLine, text: string): string {
  const shown = shownLine(line);
  if (shown === text) {
    return line.text;
  }
  let written = '';
  let rest = text;
  for (const match of line.text.matchAll(PERSON_PATTERN)) {
    const [, name = '', id = ''] = match;
    const { index } = match;
    const start = withoutMarks(line.text.slice(0, index));
    const newName = newNameOf({ name, start }, shown, text);
    const place = newName.length === 0 ? -1 : rest.indexOf(newName);
    if (place === -1) {
      continue;
    }
    written += `${rest.slice(0, place)}[${newName}|${id}]`;
    rest = rest.slice(place + newName.length);
  }
  return `${written}${rest}${line.text.endsWith(JOINING_MARK) ? JOINING_MARK : ''}`;
}

type NamePlace = { name: string; start: string };
