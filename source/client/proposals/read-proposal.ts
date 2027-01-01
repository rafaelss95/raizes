import type { CitedPerson } from '#source/client/family/document-record';
import type { Family, FamilyDocument, Person } from '#source/client/family/family-types';
import type { Reading, TextRange } from '#source/client/proposals/proposal-reading';
import type { Addition, Edit, HypothesisRemoval } from '#source/client/tree-changes/change-types';
import type { JsonRecord } from '#source/infrastructure/json-values';
import { documentRecordProblems } from '#source/checks/document-record-rules';
import { isLockedDocument } from '#source/client/family/document-access';
import { familyDocumentOrNull } from '#source/client/family/read-document';
import { doubtIdsIn } from '#source/client/proposals/doubt-tokens';
import { rangeOf, readingOf } from '#source/client/proposals/proposal-reading';
import { proposalProblems, wrongPhraseText } from '#source/client/texts/proposal-texts';
import { additionOf, peopleNeededBy } from '#source/client/tree-changes/change-parts';
import { ChangeKind } from '#source/client/tree-changes/change-types';
import { treeChangeOrNull } from '#source/client/tree-changes/read-change';
import {
  cleanTextAt,
  isRecord,
  listIn,
  parsedJson,
  valueAt,
} from '#source/infrastructure/json-values';

const DOUBT_ID_LENGTH = 2;
const PICTURE_PATTERN =
  /^data:(?<kind>image\/(?:jpeg|webp));base64,(?<bytes>[A-Za-z\d+/]+={0,2})$/u;
const PROPOSAL_VERSION = 1;
const QUOTE_LENGTH = 600;
const TEXT_LENGTH = 300;

export function readProposal(text: string, family: Family): ProposalAnswer {
  const written = parsedJson(text);
  if (!isRecord(written) || written.version !== PROPOSAL_VERSION) {
    return refused(proposalProblems.otherFile);
  }
  const document = familyDocumentOrNull(written.document);
  const pictures = listIn(written.pictures).flatMap((picture) => pictureOrNull(picture) ?? []);
  if (document == null || isLockedDocument(document)) {
    return refused(proposalProblems.brokenDocument);
  } else if (pictures.length !== document.sheets.length) {
    return refused(proposalProblems.missingPicture);
  } else if (family.documents.some(({ id }) => id === document.id)) {
    return refused(proposalProblems.alreadyInTree);
  }
  return readParts({ document, family, pictures, reading: readingOf(document), written });
}

function changeOrNull(entry: unknown): ProposedTreeChange | null {
  const change = treeChangeOrNull(valueAt(entry, 'change'));
  switch (change?.kind) {
    case ChangeKind.ADDITION:
      return change;
    case ChangeKind.DOCUMENT:
      return null;
    case ChangeKind.EDIT:
      return change.people.length === 1 ? change : null;
    case ChangeKind.HYPOTHESIS:
      return change;
    case ChangeKind.LINK:
    case ChangeKind.TEXT:
    case undefined:
      return null;
  }
}

function doubtsFrom(value: unknown, reading: Reading): ReadonlyArray<ProposalDoubt> | null {
  const doubts = listIn(value).flatMap((entry) => {
    const id = cleanTextAt(entry, 'id', DOUBT_ID_LENGTH);
    const question = cleanTextAt(entry, 'question', TEXT_LENGTH);
    const range = rangeOfDoubt(reading, id);
    return question.length === 0 || range == null ? [] : [{ id, question, range }];
  });
  const asked = new Set(doubts.map(({ id }) => id));
  const isWhole = doubts.length === listIn(value).length && asked.size === doubts.length;
  return isWhole && doubtIdsIn(reading.text).size === asked.size ? doubts : null;
}

function familyWithProposal(
  { document, family }: ProposalSource,
  known: ReadonlySet<string>,
): Family {
  const [model] = family.people;
  const people = model == null ? [] : [...known].map((id) => withId(model, id));
  return { ...family, documents: [document], people };
}

function isPossible(change: ProposedTreeChange, known: ReadonlySet<string>): boolean {
  const { person } = additionOf(change) ?? {};
  const isNew = person == null || !known.has(person.id);
  return isNew && peopleNeededBy(change).every((id) => known.has(id));
}

function pictureOrNull(value: unknown): ProposalPicture | null {
  const address = typeof value === 'string' ? value : '';
  const { bytes, kind } = PICTURE_PATTERN.exec(address)?.groups ?? {};
  return bytes == null || kind == null ? null : { address, bytes, kind };
}

function rangeOfDoubt({ pieces }: Reading, id: string): TextRange | null {
  return pieces.find(({ doubtId }) => doubtId === id) ?? null;
}

function readChanges({ family, reading, written }: ProposalSource): ReadChanges {
  const known = new Set(family.people.map(({ id }) => id));
  const changes: ProposedChange[] = [];
  for (const [index, entry] of listIn(written.changes).entries()) {
    const quote = cleanTextAt(entry, 'quote', QUOTE_LENGTH);
    const change = changeOrNull(entry);
    const range = rangeOf(reading, quote);
    if (change == null) {
      return refused(proposalProblems.brokenChange);
    } else if (range == null) {
      return refused(wrongPhraseText(quote));
    } else if (!isPossible(change, known)) {
      return refused(proposalProblems.unknownPerson);
    }
    known.add(additionOf(change)?.person.id ?? '');
    const isDoubtful = valueAt(entry, 'isDoubtful') !== false;
    changes.push({ change, id: String(index), isDoubtful, quote, range });
  }
  return { known, problem: null, value: changes };
}

function readParts(source: ProposalSource): ProposalAnswer {
  const { document, pictures, reading } = source;
  const changes = readChanges(source);
  if (changes.problem != null) {
    return changes;
  }
  const { known } = changes;
  const record = document.record ?? { facts: [], people: [] };
  const written = listIn(valueAt(valueAt(source.written.document, 'record'), 'people'));
  const people = record.people.flatMap((person) => {
    const range = rangeOf(reading, person.name);
    return range == null ? [] : [{ person, range }];
  });
  if (
    people.length < written.length ||
    documentRecordProblems(familyWithProposal(source, known)).length > 0
  ) {
    return refused(proposalProblems.brokenPerson);
  }
  const linked = [
    document.ownerIds,
    document.people,
    reading.pieces.flatMap(({ personId }) => personId ?? []),
  ].flat();
  if (!linked.every((id) => known.has(id))) {
    return refused(proposalProblems.unknownPerson);
  }
  const doubts = doubtsFrom(source.written.doubts, reading);
  return doubts == null
    ? refused(proposalProblems.brokenDoubt)
    : {
        problem: null,
        proposal: { changes: changes.value, document, doubts, people, pictures, reading },
      };
}

function refused(problem: string): RefusedProposal {
  return { problem, proposal: null };
}

function withId(person: Person, id: string): Person {
  return { ...person, id };
}

type AcceptedProposal = { problem: null; proposal: Proposal };

type FoundParts = {
  changes: ReadonlyArray<ProposedChange>;
  doubts: ReadonlyArray<ProposalDoubt>;
  people: ReadonlyArray<PlacedPerson>;
};

type GivenParts = {
  document: FamilyDocument;
  pictures: ReadonlyArray<ProposalPicture>;
  reading: Reading;
};

type KnownChanges = {
  known: ReadonlySet<string>;
  problem: null;
  value: ReadonlyArray<ProposedChange>;
};

type PlacedPerson = { person: CitedPerson; range: TextRange };

export type Proposal = FoundParts & GivenParts;

export type ProposalAnswer = AcceptedProposal | RefusedProposal;

export type ProposalDoubt = { id: string; question: string; range: TextRange };

type ProposalFile = { family: Family; written: JsonRecord };

export type ProposalPicture = { address: string; bytes: string; kind: string };

type ProposalSource = GivenParts & ProposalFile;

export type ProposedChange = {
  change: ProposedTreeChange;
  id: string;
  isDoubtful: boolean;
  quote: string;
  range: TextRange;
};

type ProposedTreeChange = Addition | Edit | HypothesisRemoval;

type ReadChanges = KnownChanges | RefusedProposal;

type RefusedProposal = { problem: string; proposal: null };
