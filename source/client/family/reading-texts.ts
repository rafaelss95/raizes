import type {
  DocumentPassage,
  Family,
  FamilyDocument,
  SummaryLink,
  TodayText,
} from '#source/client/family/family-types';
import { isLockedDocument } from '#source/client/family/document-access';
import { pageJson } from '#source/client/page/page-json';
import { isRecord } from '#source/infrastructure/json-values';

const LINE_ID_PATTERN = /^\{"id":"(?<id>[^"]+)"/u;
const LINE_SEPARATOR = '\n';

export function fillReadingTexts(
  documents: ReadonlyArray<FamilyDocument>,
  textsById: ReadonlyMap<string, ReadingTexts>,
): void {
  for (const document of documents) {
    const texts = textsById.get(document.id);
    if (texts != null && !isLockedDocument(document)) {
      Object.assign(document, texts);
    }
  }
}

export function keptLines(file: string, ids: ReadonlySet<string>): ReadonlyArray<string> {
  return file
    .split(LINE_SEPARATOR)
    .filter((line) => ids.has(LINE_ID_PATTERN.exec(line)?.groups?.id ?? ''));
}

export function readingTexts({
  id,
  modernText,
  passages,
  summaryLinks,
  todayText,
}: FamilyDocument): ReadingTexts {
  return {
    id,
    modernText,
    passages,
    ...(summaryLinks != null && { summaryLinks }),
    ...(todayText != null && { todayText }),
  };
}

export function guestTextsFile({ documents }: Family): string {
  return readingTextsAnswer(documents.map((document) => pageJson(readingTexts(document))));
}

export function readingTextsFile(documents: ReadonlyArray<FamilyDocument>): string {
  return documents.map((document) => pageJson(readingTexts(document))).join(LINE_SEPARATOR);
}

export function readingTextsAnswer(lines: ReadonlyArray<string>): string {
  return `{"documents":[${lines.join(',')}]}`;
}

export function readTextsOrNull(value: unknown): ReadingTexts | null {
  return isReadingTexts(value) ? value : null;
}

export function withReadingTexts(
  document: FamilyDocument,
  textsById: ReadonlyMap<string, ReadingTexts>,
): FamilyDocument {
  const filled = { ...document };
  fillReadingTexts([filled], textsById);
  return filled;
}

export function familyWithoutTexts(family: Family): Family {
  return { ...family, documents: family.documents.map((each) => withoutReadingTexts(each)) };
}

export function withoutReadingTexts(document: FamilyDocument): FamilyDocument {
  const kept: FamilyDocument = { ...document, modernText: '', passages: [] };
  Reflect.deleteProperty(kept, 'summaryLinks');
  Reflect.deleteProperty(kept, 'todayText');
  return kept;
}

function isReadingTexts(value: unknown): value is ReadingTexts {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.modernText === 'string' &&
    Array.isArray(value.passages)
  );
}

export type ReadingTexts = {
  id: string;
  modernText: string;
  passages: ReadonlyArray<DocumentPassage>;
  summaryLinks?: ReadonlyArray<SummaryLink>;
  todayText?: TodayText;
};
