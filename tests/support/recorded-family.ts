import type { CitedPerson, DocumentRecord } from '#source/client/family/document-record';
import type {
  DocumentLine,
  DocumentPassage,
  Family,
  FamilyDocument,
} from '#source/client/family/family-types';
import { DocumentFactKind, DocumentRole } from '#source/client/family/document-record';
import { sampleRecord } from '#tests/support/sample-document';
import { sceneFamily } from '#tests/support/scene-family';

const HALF = 0.5;
const LINE_HEIGHT_IN_PIXELS = 20;
export const LINE_WIDTH_IN_PIXELS = 100;
const PASSAGE_HEIGHT_IN_PIXELS = 400;
export const everyLine = { firstLine: 0, lastLine: 3, passage: 0 };

export function agedPerson(changes: Partial<CitedPerson> = {}): CitedPerson {
  return {
    age: '29 anos',
    id: '1',
    match: { personId: 'aunt' },
    name: 'Elisa',
    places: [everyLine],
    role: DocumentRole.BRIDE,
    ...changes,
  };
}

export function recordedDocument(
  id: string,
  { date = '18/11/1927', lines = [], cited = [agedPerson()], ...changes }: Recorded = {},
): FamilyDocument {
  const record: DocumentRecord = {
    facts: [{ date, kind: DocumentFactKind.MARRIAGE, places: [everyLine] }],
    people: cited,
  };
  const passage: DocumentPassage = {
    box: [0, 0, LINE_WIDTH_IN_PIXELS, PASSAGE_HEIGHT_IN_PIXELS],
    lines: lines.map((text, index) => writtenLine(text, index)),
    sheet: 0,
  };
  return sampleRecord({ id, passages: [passage], record, title: `Paper ${id}`, ...changes });
}

export function recordedFamily(documents: ReadonlyArray<FamilyDocument>): Family {
  return { ...sceneFamily, documents };
}

function writtenLine(text: string, index: number): DocumentLine {
  const top = index * LINE_HEIGHT_IN_PIXELS;
  const bottom = top + LINE_HEIGHT_IN_PIXELS * HALF;
  return { box: [0, top, bottom, LINE_WIDTH_IN_PIXELS, top, bottom], text };
}

type OwnFields = {
  cited?: ReadonlyArray<CitedPerson>;
  date?: string;
  lines?: ReadonlyArray<string>;
};

type PlainFields = { ownerIds: FamilyDocument['ownerIds'] };

type Recorded = OwnFields & Partial<PlainFields>;
