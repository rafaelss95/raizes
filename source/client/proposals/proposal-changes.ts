import type { CitedPerson } from '#source/client/family/document-record';
import type { Family, FamilyDocument } from '#source/client/family/family-types';
import type { Answers } from '#source/client/proposals/doubt-tokens';
import type { Proposal, ProposedChange } from '#source/client/proposals/read-proposal';
import type { AddedPerson, Edit, TreeChange } from '#source/client/tree-changes/change-types';
import type { HistoryLine } from '#source/client/tree-changes/history-rows';
import { UnreadField } from '#source/client/family/document-record';
import { familyDocumentOrNull } from '#source/client/family/read-document';
import { ChangeState } from '#source/client/proposals/change-state';
import { DOUBT_PATTERN, doubtIdsIn, withAnswers } from '#source/client/proposals/doubt-tokens';
import {
  addedRelationText,
  enteringText,
  HYPOTHESIS_TEXT,
  ofPersonText,
  recordText,
} from '#source/client/texts/proposal-texts';
import { withAddition } from '#source/client/tree-changes/added-person';
import { additionOf, editOrNull, peopleNeededBy } from '#source/client/tree-changes/change-parts';
import { ChangeKind } from '#source/client/tree-changes/change-types';
import { valuesOf } from '#source/client/tree-changes/changed-family';
import { editLines } from '#source/client/tree-changes/history-rows';
import { treeChangeOrNull } from '#source/client/tree-changes/read-change';

const DOCUMENT_ENTRY = 'document';

export function approvedChanges(
  { changes, document }: Proposal,
  { answers, chosen, built, family }: Approval,
): ReadonlyArray<ApprovedChange> {
  const selected = changes.flatMap(({ change, id }) => {
    const answered = chosen.has(id)
      ? withAnswers<TreeChange>(change, answers, treeChangeOrNull)
      : null;
    return answered == null ? [] : [{ change: answered, id }];
  });
  const added = new Set(selected.flatMap(({ change }) => addedIdOf(change) ?? []));
  const edits = selected.flatMap(({ change }) => editOrNull(change) ?? []);
  const written = selected.flatMap(({ change, id }) => {
    const whole = mergedChange(change, { added, edits, families: [built, family] });
    return whole == null ? [] : [{ change: whole, id }];
  });
  const known = new Set([family.people.map(({ id }) => id), [...added]].flat());
  const approved = approvedDocument(document, known, answers);
  return approved == null
    ? []
    : [
        { change: { document: approved, kind: ChangeKind.DOCUMENT }, id: DOCUMENT_ENTRY },
        ...written,
      ];
}

export function shownChanges(
  { changes }: Proposal,
  { answers, chosen, family }: Omit<Approval, 'built'>,
): ReadonlyArray<ShownChange> {
  let preview = family;
  const shown: ShownChange[] = [];
  const known = new Set(family.people.map(({ id }) => id));
  for (const proposed of changes) {
    const change =
      withAnswers<TreeChange>(proposed.change, answers, treeChangeOrNull) ?? proposed.change;
    const isWaiting = !peopleNeededBy(change).every((id) => known.has(id));
    const addition = additionOf(change);
    const next = addition == null ? preview : withAddition(preview, addition);
    const state = isWaiting ? ChangeState.WAITING : stateOf(preview, next, change);
    shown.push({ ...proposed, ...wordsOf(next, change), state });
    preview = next;
    const addedId = addedIdOf(change);
    if (addedId != null && state === ChangeState.OPEN && chosen.has(proposed.id)) {
      known.add(addedId);
    }
  }
  return shown;
}

function addedIdOf(change: TreeChange): string | null {
  return additionOf(change)?.person.id ?? null;
}

function approvedDocument(
  document: FamilyDocument,
  known: ReadonlySet<string>,
  answers: Answers,
): FamilyDocument | null {
  const isKnown = (id: string): boolean => known.has(id);
  const { record, ...written } = document;
  return withAnswers(
    {
      ...written,
      ...(record != null && {
        record: {
          ...record,
          people: record.people.map((person) => approvedPerson(person, known, answers)),
        },
      }),
      ownerIds: document.ownerIds.filter((id) => isKnown(id)),
      people: document.people.filter((id) => isKnown(id)),
    },
    answers,
    familyDocumentOrNull,
  );
}

function approvedPerson(
  { match, unread = [], ...person }: CitedPerson,
  known: ReadonlySet<string>,
  answers: Answers,
): CitedPerson {
  const isRead = [...doubtIdsIn(person.name)].every((id) => answers.has(id));
  const open = isRead ? unread : [UnreadField.NAME, ...unread];
  return {
    ...person,
    name: isRead ? person.name : person.name.replaceAll(DOUBT_PATTERN, '').trim(),
    ...(match != null && known.has(match.personId) && { match }),
    ...(open.length > 0 && { unread: [...new Set(open)] }),
  };
}

function editedId({ people }: Edit): string {
  const [person = null] = people;
  return person?.personId ?? '';
}

function godparentsEdit(edit: Edit): Edit | null {
  const people = edit.people.flatMap((own) => {
    const { godparents } = own.values;
    return godparents == null
      ? []
      : [
          {
            ...own,
            base: { facts: {}, godparents: [] },
            notes: { added: [], edited: [], removed: [] },
            values: { facts: {}, godparents },
          },
        ];
  });
  return people.length === 0 ? null : { ...edit, people };
}

function mergedChange(
  change: TreeChange,
  { added, edits, families }: ApprovedParts,
): TreeChange | null {
  switch (change.kind) {
    case ChangeKind.ADDITION:
      return { ...change, person: withEdits(change.person, edits) };
    case ChangeKind.DOCUMENT:
      return change;
    case ChangeKind.EDIT:
      return added.has(editedId(change)) ? godparentsEdit(change) : rebased(change, families);
    case ChangeKind.HYPOTHESIS:
    case ChangeKind.LINK:
    case ChangeKind.TEXT:
      return change;
  }
}

function nameIn({ people }: Family, id: string | null): string | null {
  return people.find((person) => person.id === id)?.name ?? null;
}

function rebased(edit: Edit, families: ReadonlyArray<Family>): Edit {
  return {
    ...edit,
    people: edit.people.map((own) => {
      const person = families.flatMap(({ people }) => people).find(({ id }) => id === own.personId);
      return person == null ? own : { ...own, base: valuesOf(person, own.values) };
    }),
  };
}

function stateOf(before: Family, after: Family, change: TreeChange): ChangeState {
  switch (change.kind) {
    case ChangeKind.ADDITION:
      return before === after ? ChangeState.BLOCKED : ChangeState.OPEN;
    case ChangeKind.DOCUMENT:
      return ChangeState.OPEN;
    case ChangeKind.EDIT:
      return editLines(before, change).some(({ after: next, before: old }) => next !== old)
        ? ChangeState.OPEN
        : ChangeState.DONE;
    case ChangeKind.HYPOTHESIS:
      return before.hypotheses.some(({ id }) => id === change.hypothesisId)
        ? ChangeState.OPEN
        : ChangeState.DONE;
    case ChangeKind.LINK:
    case ChangeKind.TEXT:
      return ChangeState.OPEN;
  }
}

function withEdits(person: AddedPerson, edits: ReadonlyArray<Edit>): AddedPerson {
  let whole = person;
  for (const { notes, personId, values } of edits.flatMap(({ people }) => people)) {
    if (personId !== person.id) {
      continue;
    }
    whole = withValues(whole, values, notes.added);
  }
  return whole;
}

function withValues(
  person: AddedPerson,
  { facts, isDeceased, name, parentageProof, sex }: EditedPerson['values'],
  notes: ReadonlyArray<string>,
): AddedPerson {
  return {
    ...person,
    facts: { ...person.facts, ...facts },
    isDeceased: isDeceased ?? person.isDeceased,
    name: name ?? person.name,
    notes: [person.notes, notes].flat(),
    parentageProof: parentageProof ?? person.parentageProof,
    sex: sex ?? person.sex,
  };
}

function wordsOf(family: Family, change: TreeChange): ShownWords {
  switch (change.kind) {
    case ChangeKind.ADDITION: {
      const { otherParentId, person, relation, relativeId } = change;
      const names = [relativeId, otherParentId].flatMap((id) => nameIn(family, id) ?? []);
      const detail = addedRelationText(relation, person.sex, [...new Set(names)]);
      return {
        lines: [{ after: detail, before: '', label: '' }],
        title: enteringText(person.name),
      };
    }
    case ChangeKind.DOCUMENT:
      return { lines: [], title: '' };
    case ChangeKind.EDIT:
      return wordsOfEdit(family, change);
    case ChangeKind.HYPOTHESIS:
      return { lines: [{ after: change.title, before: '', label: '' }], title: HYPOTHESIS_TEXT };
    case ChangeKind.LINK:
    case ChangeKind.TEXT:
      return { lines: [], title: '' };
  }
}

function wordsOfEdit(family: Family, edit: Edit): ShownWords {
  const name = nameIn(family, editedId(edit)) ?? '';
  const lines = editLines(family, edit);
  const [line = null] = lines;
  return line == null || lines.length > 1
    ? { lines, title: recordText(name) }
    : { lines: [{ ...line, label: '' }], title: ofPersonText(line.label, name) };
}

type Approval = { answers: Answers; built: Family; chosen: ReadonlySet<string>; family: Family };

export type ApprovedChange = { change: TreeChange; id: string };

type ApprovedParts = {
  added: ReadonlySet<string>;
  edits: ReadonlyArray<Edit>;
  families: ReadonlyArray<Family>;
};

type ChangeStanding = { state: ChangeState };

type EditedPerson = Edit['people'][number];

export type ShownChange = ChangeStanding & ProposedChange & ShownWords;

type ShownWords = { lines: ReadonlyArray<HistoryLine>; title: string };
