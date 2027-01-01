import type {
  Box,
  DocumentLine,
  DocumentPassage,
  DocumentSheet,
  FamilyDocument,
} from '#source/client/family/family-types';
import {
  DocumentAccess,
  isLockedDocument,
  writtenAccess,
} from '#source/client/family/document-access';
import { lockedDocument } from '#source/client/family/locked-document';
import { documentRecordOrNull } from '#source/client/family/read-document-record';
import { cleanText, cleanTextAt, listIn, valueAt } from '#source/infrastructure/json-values';
import { DOCUMENT_PICTURES_PATH } from '#source/infrastructure/wire-format';

export const ADDED_ID_PATTERN = /^added-[\da-f-]{8,40}$/u;
const MAXIMUM_SHEET_COUNT = 12;
const ADDRESS_PATTERN = /^https:\/\/[^\s"'<>]+$/u;
const BOX_SIDE_COUNT = 4;
const ID_LENGTH = 80;
const LINE_BOX_SIDE_COUNT = 6;
const LINE_LENGTH = 600;
const LONG_TEXT_LENGTH = 6000;
const MAXIMUM_LINE_COUNT = 400;
const MAXIMUM_PASSAGE_COUNT = 40;
const MAXIMUM_PERSON_COUNT = 80;
const TITLE_LENGTH = 300;
const YEAR_LENGTH = 40;

export function familyDocumentOrNull(value: unknown): FamilyDocument | null {
  const id = cleanTextAt(value, 'id', ID_LENGTH);
  const kind = cleanTextAt(value, 'kind', TITLE_LENGTH);
  const title = cleanTextAt(value, 'title', TITLE_LENGTH);
  const sheets = sheetsOrNull(id, valueAt(value, 'sheets'));
  if (!ADDED_ID_PATTERN.test(id) || kind.length === 0 || title.length === 0 || sheets == null) {
    return null;
  }
  const address = cleanTextAt(value, 'address', TITLE_LENGTH);
  const document: FamilyDocument = {
    access: accessOf(value),
    address: ADDRESS_PATTERN.test(address) ? address : '',
    id,
    kind,
    location: cleanTextAt(value, 'location', TITLE_LENGTH),
    modernText: cleanTextAt(value, 'modernText', LONG_TEXT_LENGTH),
    ownerIds: idsAt(value, 'ownerIds'),
    passages: [],
    people: idsAt(value, 'people'),
    sheets,
    thumbnail: documentPicturePath(id, 0),
    title,
    year: cleanTextAt(value, 'year', YEAR_LENGTH),
  };
  if (isLockedDocument(document)) {
    return lockedDocument(document);
  }
  const passages = passagesOrNull(valueAt(value, 'passages'), sheets.length);
  const record = documentRecordOrNull(valueAt(value, 'record'));
  return passages == null || sheets.length === 0
    ? null
    : { ...document, passages, ...(record != null && { record }) };
}

function accessOf(value: unknown): DocumentAccess {
  return writtenAccess(value) ?? DocumentAccess.RESERVED;
}

function boxOrNull(value: unknown): Box | null {
  const measures = measuresIn(value);
  const [left = 0, top = 0, right = 0, bottom = 0] = measures;
  return measures.length === BOX_SIDE_COUNT && left < right && top < bottom
    ? [left, top, right, bottom]
    : null;
}

function documentPicturePath(id: string, sheetIndex: number): string {
  return `${DOCUMENT_PICTURES_PATH}/${id}/${String(sheetIndex)}`;
}

function idsAt(value: unknown, key: string): ReadonlyArray<string> {
  const ids = listIn(valueAt(value, key))
    .slice(0, MAXIMUM_PERSON_COUNT)
    .flatMap((id) => cleanText(id, ID_LENGTH) || []);
  return [...new Set(ids)];
}

function isMeasure(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function lineBoxOrNull(value: unknown): DocumentLine['box'] | null {
  const measures = measuresIn(value);
  const [startX = 0, startTop = 0, startBottom = 0, endX = 0, endTop = 0, endBottom = 0] = measures;
  return measures.length === LINE_BOX_SIDE_COUNT && startX < endX
    ? [startX, startTop, startBottom, endX, endTop, endBottom]
    : null;
}

function lineOrNull(value: unknown): DocumentLine | null {
  const box = lineBoxOrNull(valueAt(value, 'box'));
  const text = cleanTextAt(value, 'text', LINE_LENGTH);
  const names = listIn(valueAt(value, 'names')).flatMap((name) => {
    const end = valueAt(name, 'end');
    const start = valueAt(name, 'start');
    const personId = cleanTextAt(name, 'personId', ID_LENGTH);
    return isMeasure(end) && isMeasure(start) && personId.length > 0
      ? [{ end, personId, start }]
      : [];
  });
  return box == null || text.length === 0
    ? null
    : { box, ...(names.length > 0 && { names }), text };
}

function measuresIn(value: unknown): ReadonlyArray<number> {
  return listIn(value).filter((measure) => isMeasure(measure));
}

function passageOrNull(value: unknown, sheetCount: number): DocumentPassage | null {
  const box = boxOrNull(valueAt(value, 'box'));
  const lines = wholeListOrNull(valueAt(value, 'lines'), MAXIMUM_LINE_COUNT, lineOrNull);
  const sheet = valueAt(value, 'sheet');
  const isKnownSheet = isMeasure(sheet) && Number.isInteger(sheet) && sheet < sheetCount;
  return box != null && lines != null && isKnownSheet ? { box, lines, sheet } : null;
}

function passagesOrNull(value: unknown, sheetCount: number): ReadonlyArray<DocumentPassage> | null {
  return wholeListOrNull(value, MAXIMUM_PASSAGE_COUNT, (passage) =>
    passageOrNull(passage, sheetCount),
  );
}

function sheetsOrNull(id: string, value: unknown): ReadonlyArray<DocumentSheet> | null {
  let offset = 0;
  const sheets: DocumentSheet[] = [];
  for (const [index, sheet] of listIn(value).entries()) {
    const height = valueAt(sheet, 'height');
    const width = valueAt(sheet, 'width');
    if (!isMeasure(height) || !isMeasure(width) || height === 0 || width === 0) {
      return null;
    }
    const page = boxOrNull(valueAt(sheet, 'page')) ?? [0, 0, width, height];
    const spine = valueAt(sheet, 'spine');
    sheets.push({
      file: documentPicturePath(id, index),
      height,
      offset,
      page,
      spine: isMeasure(spine) ? spine : 0,
      width,
    });
    offset += width;
  }
  return sheets.length > MAXIMUM_SHEET_COUNT ? null : sheets;
}

function wholeListOrNull<T>(
  value: unknown,
  maximumCount: number,
  read: (item: unknown) => T | null,
): ReadonlyArray<T> | null {
  const items = listIn(value);
  const known = items.flatMap((item) => read(item) ?? []);
  return items.length === 0 || items.length > maximumCount || known.length < items.length
    ? null
    : known;
}
