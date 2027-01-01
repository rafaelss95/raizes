import type {
  Family,
  FamilyUpdate,
  Person,
  UpdateSubject,
} from '#source/client/family/family-types';
import type {
  DocumentAddition,
  Edit,
  PersonEdit,
  PersonFacts,
  PersonValues,
  TextCorrection,
  TreeChange,
  TreeEntry,
} from '#source/client/tree-changes/change-types';
import { documentText, withDocumentText } from '#source/client/family/document-text';
import { SubjectKind } from '#source/client/family/family-types';
import { changeDetail, changeTitle } from '#source/client/texts/tree-news-texts';
import { withAddition } from '#source/client/tree-changes/added-person';
import { ChangeKind } from '#source/client/tree-changes/change-types';
import { withLinkRemoval } from '#source/client/tree-changes/link-removal';
import { notesWith } from '#source/client/tree-changes/note-changes';
import { factOf, personWithFacts } from '#source/client/tree-changes/person-facts';
import { factFields } from '#source/client/tree-changes/read-change';

export const TREE_CHANGE_UPDATE_PREFIX = 'tree-change-';
const usualKeys = ['godparents', 'isDeceased', 'name'] as const;

export function activeEntries(entries: ReadonlyArray<TreeEntry>): ReadonlyArray<ActiveEntry> {
  const undone = undoneIds(entries);
  return inOrder(entries).flatMap((entry) => {
    const { change, id } = entry;
    return isTreeChange(change) && !undone.has(id) ? [{ ...entry, change }] : [];
  });
}

export function changedFamily(built: Family, entries: ReadonlyArray<TreeEntry>): Family {
  let changed = built;
  for (const entry of activeEntries(entries)) {
    changed = familyWithEntry(built, changed, entry);
  }
  return changed;
}

export function familyWithEntry(built: Family, family: Family, entry: ActiveEntry): Family {
  const changed = familyWithChange(built, family, entry.change);
  return changed === family
    ? family
    : { ...changed, updates: [updatesOf(changed, family, entry), family.updates ?? []].flat() };
}

export function inOrder(entries: ReadonlyArray<TreeEntry>): ReadonlyArray<TreeEntry> {
  return entries.toSorted(
    (one, other) => one.createdAt.localeCompare(other.createdAt) || one.id.localeCompare(other.id),
  );
}

export function isTreeChange(change: TreeEntry['change']): change is TreeChange {
  return change.kind !== ChangeKind.REDO && change.kind !== ChangeKind.UNDO;
}

export function undoneIds(entries: ReadonlyArray<TreeEntry>): ReadonlySet<string> {
  const undone = new Set<string>();
  for (const { change } of inOrder(entries)) {
    switch (change.kind) {
      case ChangeKind.ADDITION:
      case ChangeKind.DOCUMENT:
      case ChangeKind.EDIT:
      case ChangeKind.HYPOTHESIS:
      case ChangeKind.LINK:
        break;
      case ChangeKind.REDO:
        undone.delete(change.changeId);
        break;
      case ChangeKind.TEXT:
        break;
      case ChangeKind.UNDO:
        undone.add(change.changeId);
        break;
    }
  }
  return undone;
}

export function valuesOf(person: Person, wanted: PersonValues): PersonValues {
  const facts = factFields.flatMap((field) =>
    wanted.facts[field] == null ? [] : [[field, factOf(person, field)] as const],
  );
  const { isDeceased, name } = wanted;
  return {
    facts: Object.fromEntries(facts),
    ...(wanted.godparents != null && { godparents: person.godparents ?? [] }),
    ...(isDeceased != null && { isDeceased: person.isDeceased === true }),
    ...(name != null && { name: person.name }),
    ...(Object.hasOwn(wanted, 'parentageProof') && {
      parentageProof: person.parentageProof ?? null,
    }),
    ...(Object.hasOwn(wanted, 'sex') && { sex: person.sex ?? null }),
  };
}

function editedPerson(built: Family, person: Person, edit: PersonEdit): Person {
  const builtPerson = built.people.find(({ id }) => id === edit.personId);
  const values =
    builtPerson == null ? edit.values : openValues(edit, valuesOf(builtPerson, edit.values));
  const { godparents, isDeceased, name, parentageProof, sex } = values;
  const { parentageProof: oldProof, sex: oldSex, ...others } = person;
  const shownProof = Object.hasOwn(values, 'parentageProof') ? parentageProof : oldProof;
  const shownSex = Object.hasOwn(values, 'sex') ? sex : oldSex;
  return personWithFacts(
    {
      ...others,
      ...(godparents != null && { godparents }),
      ...(isDeceased === true && { isDeceased }),
      ...(name != null && { name }),
      ...(shownProof != null && { parentageProof: shownProof }),
      ...(shownSex != null && { sex: shownSex }),
      notes: notesWith(person.notes, edit.notes),
    },
    values.facts,
    built.places,
  );
}

function familyWithChange(built: Family, family: Family, change: TreeChange): Family {
  switch (change.kind) {
    case ChangeKind.ADDITION:
      return withAddition(family, change);
    case ChangeKind.DOCUMENT:
      return familyWithDocument(family, change);
    case ChangeKind.EDIT:
      return familyWithEdit(built, family, change);
    case ChangeKind.HYPOTHESIS: {
      const hypotheses = family.hypotheses.filter(({ id }) => id !== change.hypothesisId);
      return hypotheses.length === family.hypotheses.length ? family : { ...family, hypotheses };
    }
    case ChangeKind.LINK:
      return withLinkRemoval(family, change);
    case ChangeKind.TEXT:
      return familyWithText(built, family, change);
  }
}

function familyWithDocument(family: Family, { document }: DocumentAddition): Family {
  return family.documents.some(({ id }) => id === document.id)
    ? family
    : { ...family, documents: [...family.documents, document] };
}

function familyWithEdit(built: Family, family: Family, { people: edits }: Edit): Family {
  const editsById = new Map(edits.map((edit) => [edit.personId, edit]));
  if (!family.people.some(({ id }) => editsById.has(id))) {
    return family;
  }
  const people = family.people.map((person) => {
    const edit = editsById.get(person.id);
    return edit == null ? person : editedPerson(built, person, edit);
  });
  return { ...family, people };
}

function familyWithText(built: Family, family: Family, correction: TextCorrection): Family {
  const { base, documentId, part, text } = correction;
  const builtDocument = [built, family]
    .flatMap(({ documents }) => documents)
    .find(({ id }) => id === documentId);
  if (builtDocument == null || documentText(builtDocument, part).trim() !== base) {
    return family;
  }
  const documents = family.documents.map((familyDocument) =>
    familyDocument.id === documentId
      ? withDocumentText(familyDocument, part, text)
      : familyDocument,
  );
  return { ...family, documents };
}

function isSame(one: unknown, other: unknown): boolean {
  return JSON.stringify(one) === JSON.stringify(other);
}

function openFacts({ base, values }: PersonEdit, now: PersonValues): PersonFacts {
  const facts = factFields.flatMap((field) => {
    const fact = values.facts[field];
    return fact != null && isSame(base.facts[field], now.facts[field])
      ? [[field, fact] as const]
      : [];
  });
  return Object.fromEntries(facts);
}

function openValues(edit: PersonEdit, now: PersonValues): PersonValues {
  const { base, values } = edit;
  const { parentageProof, sex } = values;
  const isOpen = (key: keyof PersonValues): boolean =>
    Object.hasOwn(values, key) && isSame(base[key], now[key]);
  const kept = usualKeys.filter((key) => isOpen(key) && values[key] != null);
  return {
    facts: openFacts(edit, now),
    ...Object.fromEntries(kept.map((key) => [key, values[key]])),
    ...(isOpen('parentageProof') && { parentageProof: parentageProof ?? null }),
    ...(isOpen('sex') && { sex: sex ?? null }),
  };
}

function personSubject(change: TreeChange): UpdateSubject | null {
  const personId = subjectOf(change);
  return personId == null ? null : { id: personId, kind: SubjectKind.PERSON };
}

function updatesOf(
  changed: Family,
  before: Family,
  { authorId, change, createdAt, id, isOwn }: ActiveEntry,
): ReadonlyArray<FamilyUpdate> {
  if (isOwn) {
    return [];
  }
  const personId = subjectOf(change);
  const isShown = personId == null || changed.people.some(({ id: other }) => other === personId);
  const subject = isShown ? updateSubjectOf(change) : null;
  const name = [changed, before]
    .flatMap(({ people }) => people.filter((person) => person.id === personId))
    .at(0)?.name;
  return [
    {
      createdAt,
      detail: changeDetail(change) ?? '',
      id: `${TREE_CHANGE_UPDATE_PREFIX}${id}`,
      title: changeTitle(change, name ?? ''),
      ...(authorId != null && { authorId }),
      ...(subject != null && { subject }),
    },
  ];
}

export function subjectOf(change: TreeChange): string | null {
  switch (change.kind) {
    case ChangeKind.ADDITION:
      return change.person.id;
    case ChangeKind.DOCUMENT:
      return null;
    case ChangeKind.EDIT: {
      const [edit = null] = change.people;
      return edit?.personId ?? null;
    }
    case ChangeKind.HYPOTHESIS:
      return null;
    case ChangeKind.LINK:
      return change.personId;
    case ChangeKind.TEXT:
      return null;
  }
}

function updateSubjectOf(change: TreeChange): UpdateSubject | null {
  switch (change.kind) {
    case ChangeKind.ADDITION:
      return personSubject(change);
    case ChangeKind.DOCUMENT:
      return { id: change.document.id, kind: SubjectKind.DOCUMENT };
    case ChangeKind.EDIT:
      return personSubject(change);
    case ChangeKind.HYPOTHESIS:
      return null;
    case ChangeKind.LINK:
      return { id: change.personId, kind: SubjectKind.PERSON };
    case ChangeKind.TEXT:
      return { id: change.documentId, kind: SubjectKind.DOCUMENT };
  }
}

type ActiveChange = { change: TreeChange };

export type ActiveEntry = ActiveChange & Omit<TreeEntry, 'change'>;
