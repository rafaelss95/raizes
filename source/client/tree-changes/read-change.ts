import type { Godparent } from '#source/client/family/family-types';
import type {
  AddedPerson,
  Addition,
  Edit,
  FactValue,
  HypothesisRemoval,
  LinkRemoval,
  PersonEdit,
  PersonFacts,
  PersonValues,
  StatusChange,
  TextCorrection,
  TreeChange,
  TreeEntry,
} from '#source/client/tree-changes/change-types';
import { textPartOrNull } from '#source/client/family/document-text';
import { Proof, Sex } from '#source/client/family/family-types';
import { ChangeKind, FactField, Relation } from '#source/client/tree-changes/change-types';
import { cleanText, isRecord, valueAt } from '#source/infrastructure/json-values';

const ADDED_ID_PATTERN = /^added-[\da-f-]{8,40}$/u;
const CHANGE_ID_PATTERN = /^[\da-f-]{8,40}$/u;
const CARD_LENGTH = 40;
const FACT_LENGTH = 600;
const ID_LENGTH = 80;
const DOCUMENT_TEXT_LENGTH = 6000;
const MAXIMUM_GODPARENT_COUNT = 8;
const MAXIMUM_LINK_COUNT = 8;
const MAXIMUM_NOTE_COUNT = 40;
const MAXIMUM_PERSON_COUNT = 4;
const NAME_LENGTH = 160;
const NOTE_LENGTH = 3000;
const TITLE_LENGTH = 300;
export const factFields = Object.values(FactField);
const kinds = enumValues(ChangeKind);
const proofs = enumValues(Proof);
const relations = enumValues(Relation);
const sexes = enumValues(Sex);

export function changeIdOrNull(value: unknown): string | null {
  return typeof value === 'string' && CHANGE_ID_PATTERN.test(value) ? value : null;
}

export function proofOrNull(value: unknown): Proof | null {
  return memberOf(proofs, value);
}

export function relationOrNull(value: unknown): Relation | null {
  return memberOf(relations, value);
}

export function sexOrNull(value: unknown): Sex | null {
  return memberOf(sexes, value);
}

export function treeChangeOrNull(value: unknown): TreeChange | null {
  switch (memberOf(kinds, valueAt(value, 'kind'))) {
    case ChangeKind.ADDITION:
      return additionOrNull(value);
    case ChangeKind.EDIT:
      return editOrNull(value);
    case ChangeKind.HYPOTHESIS:
      return hypothesisOrNull(value);
    case ChangeKind.LINK:
      return linkRemovalOrNull(value);
    case ChangeKind.REDO:
      return null;
    case ChangeKind.TEXT:
      return textCorrectionOrNull(value);
    case ChangeKind.UNDO:
    case null:
      return null;
  }
}

export function treeEntryOrNull(value: unknown): TreeEntry | null {
  const id = changeIdOrNull(valueAt(value, 'id'));
  const written = valueAt(value, 'change');
  const change = statusChangeOrNull(written) ?? treeChangeOrNull(written);
  return id == null || change == null
    ? null
    : {
        authorId: cleanText(valueAt(value, 'authorId'), ID_LENGTH) || null,
        change,
        createdAt: cleanText(valueAt(value, 'createdAt'), ID_LENGTH),
        email: cleanText(valueAt(value, 'email'), NAME_LENGTH),
        id,
        isOwn: valueAt(value, 'isOwn') === true,
        suggestedBy: cleanText(valueAt(value, 'suggestedBy'), NAME_LENGTH),
        suggestedByEmail: cleanText(valueAt(value, 'suggestedByEmail'), NAME_LENGTH),
        suggestionId: cleanText(valueAt(value, 'suggestionId'), ID_LENGTH),
      };
}

function additionOrNull(value: unknown): Addition | null {
  const person = addedPersonOrNull(valueAt(value, 'person'));
  const relation = relationOrNull(valueAt(value, 'relation'));
  const relativeId = textAt(value, 'relativeId', ID_LENGTH);
  return person == null || relation == null || relativeId.length === 0
    ? null
    : {
        isCouple: valueAt(value, 'isCouple') === true,
        kind: ChangeKind.ADDITION,
        otherParentId: textAt(value, 'otherParentId', ID_LENGTH) || null,
        person,
        relation,
        relativeId,
      };
}

function addedPersonOrNull(value: unknown): AddedPerson | null {
  const id = textAt(value, 'id', ID_LENGTH);
  const name = textAt(value, 'name', NAME_LENGTH);
  return ADDED_ID_PATTERN.test(id) && name.length > 0
    ? {
        facts: factsFrom(valueAt(value, 'facts')),
        id,
        isDeceased: valueAt(value, 'isDeceased') === true,
        name,
        notes: notesFrom(valueAt(value, 'notes')),
        parentageProof: proofOrNull(valueAt(value, 'parentageProof')),
        sex: sexOrNull(valueAt(value, 'sex')),
      }
    : null;
}

function editOrNull(value: unknown): Edit | null {
  const listed = valueAt(value, 'people');
  const people = (Array.isArray(listed) ? (listed as ReadonlyArray<unknown>) : []).map((person) =>
    personEditOrNull(person),
  );
  const read = people.filter((person) => person != null);
  return read.length === 0 || read.length < people.length || read.length > MAXIMUM_PERSON_COUNT
    ? null
    : { kind: ChangeKind.EDIT, people: read };
}

function enumValues<T extends string>(members: Readonly<Record<string, T>>): ReadonlySet<T> {
  return new Set(Object.values(members));
}

function factFrom(value: unknown): FactValue {
  return {
    card: textAt(value, 'card', CARD_LENGTH),
    place: textAt(value, 'place', NAME_LENGTH),
    proof: proofOrNull(valueAt(value, 'proof')),
    text: textAt(value, 'text', FACT_LENGTH),
  };
}

function factsFrom(value: unknown): PersonFacts {
  return Object.fromEntries(
    factFields.flatMap((field) => {
      const fact = valueAt(value, field);
      return isRecord(fact) ? [[field, factFrom(fact)]] : [];
    }),
  );
}

function godparentsFrom(value: unknown): ReadonlyArray<Godparent> {
  return (Array.isArray(value) ? (value as ReadonlyArray<unknown>) : [])
    .slice(0, MAXIMUM_GODPARENT_COUNT)
    .flatMap((godparent): ReadonlyArray<Godparent> => {
      const name = textAt(godparent, 'name', NAME_LENGTH);
      const note = textAt(godparent, 'note', NOTE_LENGTH);
      const personId = textAt(godparent, 'personId', ID_LENGTH);
      const details = {
        ...(valueAt(godparent, 'isProbable') === true && { isProbable: true }),
        ...(note.length > 0 && { note }),
      };
      if (personId.length > 0) {
        return [{ personId, ...details }];
      }
      return name.length === 0 ? [] : [{ name, ...details }];
    });
}

function hypothesisOrNull(value: unknown): HypothesisRemoval | null {
  const hypothesisId = textAt(value, 'hypothesisId', ID_LENGTH);
  return hypothesisId.length === 0
    ? null
    : { hypothesisId, kind: ChangeKind.HYPOTHESIS, title: textAt(value, 'title', TITLE_LENGTH) };
}

function linkRemovalOrNull(value: unknown): LinkRemoval | null {
  const listed = valueAt(value, 'relativeIds');
  const relativeIds = (Array.isArray(listed) ? (listed as ReadonlyArray<unknown>) : []).flatMap(
    (id) => cleanText(id, ID_LENGTH) || [],
  );
  const personId = textAt(value, 'personId', ID_LENGTH);
  const reason = textAt(value, 'reason', FACT_LENGTH);
  const isWritten = personId.length > 0 && reason.length > 0;
  return isWritten && relativeIds.length > 0 && relativeIds.length <= MAXIMUM_LINK_COUNT
    ? { kind: ChangeKind.LINK, personId, reason, relativeIds }
    : null;
}

function memberOf<T extends string>(members: ReadonlySet<T>, value: unknown): T | null {
  for (const member of members) {
    if (member === value) {
      return member;
    }
  }
  return null;
}

function noteEditsFrom(value: unknown): PersonEdit['notes']['edited'] {
  return (Array.isArray(value) ? (value as ReadonlyArray<unknown>) : [])
    .slice(0, MAXIMUM_NOTE_COUNT)
    .flatMap((edit) => {
      const after = textAt(edit, 'after', NOTE_LENGTH);
      const before = textAt(edit, 'before', NOTE_LENGTH);
      return after.length === 0 || before.length === 0 ? [] : [{ after, before }];
    });
}

function notesFrom(value: unknown): ReadonlyArray<string> {
  return (Array.isArray(value) ? (value as ReadonlyArray<unknown>) : [])
    .slice(0, MAXIMUM_NOTE_COUNT)
    .flatMap((note) => cleanText(note, NOTE_LENGTH) || []);
}

function personEditOrNull(value: unknown): PersonEdit | null {
  const personId = textAt(value, 'personId', ID_LENGTH);
  const notes = valueAt(value, 'notes');
  return personId.length === 0
    ? null
    : {
        base: valuesFrom(valueAt(value, 'base')),
        notes: {
          added: notesFrom(valueAt(notes, 'added')),
          edited: noteEditsFrom(valueAt(notes, 'edited')),
          removed: notesFrom(valueAt(notes, 'removed')),
        },
        personId,
        values: valuesFrom(valueAt(value, 'values')),
      };
}

function statusChangeOrNull(value: unknown): StatusChange | null {
  const kind = memberOf(kinds, valueAt(value, 'kind'));
  const changeId = changeIdOrNull(valueAt(value, 'changeId'));
  return changeId != null && (kind === ChangeKind.REDO || kind === ChangeKind.UNDO)
    ? { changeId, kind }
    : null;
}

function textAt(value: unknown, key: string, maximumLength: number): string {
  return cleanText(valueAt(value, key), maximumLength);
}

function textCorrectionOrNull(value: unknown): TextCorrection | null {
  const documentId = textAt(value, 'documentId', ID_LENGTH);
  const part = textPartOrNull(valueAt(value, 'part'));
  const text = textAt(value, 'text', DOCUMENT_TEXT_LENGTH);
  return part == null || documentId.length === 0 || text.length === 0
    ? null
    : {
        base: textAt(value, 'base', DOCUMENT_TEXT_LENGTH),
        documentId,
        kind: ChangeKind.TEXT,
        part,
        text,
        title: textAt(value, 'title', TITLE_LENGTH),
      };
}

function valuesFrom(value: unknown): PersonValues {
  const name = textAt(value, 'name', NAME_LENGTH);
  const isDeceased = valueAt(value, 'isDeceased');
  return {
    facts: factsFrom(valueAt(value, 'facts')),
    ...(isRecord(value) &&
      'godparents' in value && { godparents: godparentsFrom(value.godparents) }),
    ...(typeof isDeceased === 'boolean' && { isDeceased }),
    ...(name.length > 0 && { name }),
    ...(isRecord(value) &&
      'parentageProof' in value && { parentageProof: proofOrNull(value.parentageProof) }),
    ...(isRecord(value) && 'sex' in value && { sex: sexOrNull(value.sex) }),
  };
}
