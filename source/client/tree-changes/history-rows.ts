import type { Family } from '#source/client/family/family-types';
import type {
  Edit,
  FactValue,
  LinkRemoval,
  PersonValues,
  TreeChange,
  TreeEntry,
} from '#source/client/tree-changes/change-types';
import type { ActiveEntry } from '#source/client/tree-changes/changed-family';
import { changedExcerpt } from '#source/client/corrections/changed-part';
import { godparentName } from '#source/client/family/godparents';
import { godparentTexts } from '#source/client/texts/godparent-texts';
import { listedText } from '#source/client/texts/joined-text';
import {
  parentageProofNames,
  proofNames,
  treeChangesTexts,
} from '#source/client/texts/tree-changes-texts';
import { changeTitle, factNames } from '#source/client/texts/tree-news-texts';
import { unlinkTexts } from '#source/client/texts/unlink-texts';
import { ChangeKind, FactField } from '#source/client/tree-changes/change-types';
import {
  familyWithEntry,
  inOrder,
  isTreeChange,
  subjectOf,
  undoneIds,
  valuesOf,
} from '#source/client/tree-changes/changed-family';
import { removalOutcome } from '#source/client/tree-changes/link-removal';
import { factFields } from '#source/client/tree-changes/read-change';

export function historyRows(
  built: Family,
  entries: ReadonlyArray<TreeEntry>,
  personId: string | null,
): ReadonlyArray<HistoryRow> {
  const lastEmails = new Map(
    inOrder(entries).map(({ change, email, id }) => [
      isTreeChange(change) ? id : change.changeId,
      email,
    ]),
  );
  const undone = undoneIds(entries);
  const rows: HistoryRow[] = [];
  let family = built;
  for (const { change, ...author } of inOrder(entries)) {
    if (!isTreeChange(change)) {
      continue;
    }
    const entry: ActiveEntry = { ...author, change };
    const isUndone = undone.has(entry.id);
    if (personId == null || peopleOf(entry).includes(personId)) {
      const isOwnStep = entry.email.length > 0 && lastEmails.get(entry.id) === entry.email;
      rows.push({ ...rowOf(built, family, entry), isOwnStep, isUndone });
    }
    family = isUndone ? family : familyWithEntry(built, family, entry);
  }
  return rows.toReversed();
}

function authorName({ people }: Family, { authorId, email }: ActiveEntry): string {
  return people.find(({ id }) => id === authorId)?.name ?? email;
}

export function editLines(family: Family, { people }: Edit): ReadonlyArray<HistoryLine> {
  const [edit = null] = people;
  const person = family.people.find(({ id }) => id === edit?.personId);
  if (edit == null || person == null) {
    return [];
  }
  const label = treeChangesTexts.newNote;
  const before = shownValues(valuesOf(person, edit.values));
  const values = [...shownValues(edit.values)];
  return [
    values.map(([name, text]) => ({ after: text, before: before.get(name) ?? '', label: name })),
    edit.notes.removed.map((note) => ({ after: '', before: note, label })),
    edit.notes.edited.map((note) => ({ ...note, label })),
    edit.notes.added.map((note) => ({ after: note, before: '', label })),
  ].flat();
}

function linkLines(family: Family, removal: LinkRemoval): ReadonlyArray<HistoryLine> {
  const { leaving } = removalOutcome(family, removal);
  const lines = [
    [unlinkTexts.unlinkedFrom, namesIn(family, removal.relativeIds)],
    [unlinkTexts.reasonOf, removal.reason],
    [unlinkTexts.leftWith(leaving.length), leaving.map(({ name }) => name).join(', ')],
  ] as const;
  return lines.flatMap(([label, text]) =>
    text.length === 0 ? [] : [{ after: '', before: '', label, text }],
  );
}

function namesIn({ people }: Family, ids: ReadonlyArray<string>): string {
  const names = people.flatMap(({ id, name }) => (ids.includes(id) ? [name] : []));
  return listedText(names);
}

function linesOf(family: Family, change: TreeChange): ReadonlyArray<HistoryLine> {
  switch (change.kind) {
    case ChangeKind.ADDITION:
      return [];
    case ChangeKind.DOCUMENT:
      return [{ after: '', before: '', label: change.document.title }];
    case ChangeKind.EDIT:
      return editLines(family, change);
    case ChangeKind.HYPOTHESIS:
      return [{ after: '', before: change.title, label: '' }];
    case ChangeKind.LINK:
      return linkLines(family, change);
    case ChangeKind.TEXT: {
      const { base, text, title } = change;
      const after = changedExcerpt(text, base);
      return [{ after, before: changedExcerpt(base, text), label: title }];
    }
  }
}

function nameIn(families: ReadonlyArray<Family>, personId: string | null): string {
  const people = families.flatMap((family) => family.people);
  return people.find(({ id }) => id === personId)?.name ?? '';
}

function peopleOf({ change }: ActiveEntry): ReadonlyArray<string> {
  switch (change.kind) {
    case ChangeKind.ADDITION:
      return [change.person.id, change.relativeId];
    case ChangeKind.DOCUMENT:
      return change.document.people;
    case ChangeKind.EDIT:
      return change.people.map(({ personId }) => personId);
    case ChangeKind.HYPOTHESIS:
      return [];
    case ChangeKind.LINK:
      return [change.personId, change.relativeIds].flat();
    case ChangeKind.TEXT:
      return [];
  }
}

function rowOf(built: Family, family: Family, entry: ActiveEntry): ShownRow {
  const { change, createdAt, id, suggestedBy } = entry;
  const personId = subjectOf(change);
  const name = nameIn([family, familyWithEntry(built, family, entry)], personId);
  return {
    authorName: authorName(family, entry),
    createdAt,
    id,
    lines: linesOf(family, change),
    personId,
    suggestedBy,
    title: changeTitle(change, name),
  };
}

function shownFact(field: FactField, fact: FactValue): readonly [string, string] {
  const { card, proof } = fact;
  const text = fact.text || card;
  const proofText = text.length === 0 || proof == null ? '' : ` [${proofNames[proof]}]`;
  return [factNames[field], `${text}${proofText}`];
}

function shownValues(values: PersonValues): ReadonlyMap<string, string> {
  const { facts, godparents, isDeceased, name, parentageProof, sex } = values;
  const parentage =
    parentageProof == null
      ? ''
      : (parentageProofNames[parentageProof] ?? proofNames[parentageProof]);
  const shown = [
    name == null ? [] : [[treeChangesTexts.name, name] as const],
    Object.hasOwn(values, 'sex')
      ? [[treeChangesTexts.sex, sex == null ? '' : treeChangesTexts.sexes[sex]] as const]
      : [],
    factFields.flatMap((field) => (facts[field] == null ? [] : [shownFact(field, facts[field])])),
    godparents == null
      ? []
      : [
          [
            godparentTexts.godparents,
            godparents.map((godparent) => godparentName(godparent)).join(', '),
          ] as const,
        ],
    isDeceased === true ? [[factNames[FactField.DEATH], treeChangesTexts.dead] as const] : [],
    Object.hasOwn(values, 'parentageProof')
      ? [[treeChangesTexts.parentage, parentage] as const]
      : [],
  ];
  return new Map(shown.flat());
}

export type HistoryLine = { after: string; before: string; label: string; text?: string };

export type HistoryRow = RowState & ShownRow;

type RowState = { isOwnStep: boolean; isUndone: boolean };

type ShownRow = {
  authorName: string;
  createdAt: string;
  id: string;
  lines: ReadonlyArray<HistoryLine>;
  personId: string | null;
  suggestedBy: string;
  title: string;
};
