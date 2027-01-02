import type { Person } from '#source/client/family/family-types';
import type { WrittenForm } from '#source/client/forms/written-form';
import type { FormProblem } from '#source/client/tree-changes/form-answer';
import { Proof } from '#source/client/family/family-types';
import { parentsNote } from '#source/client/family/link-doubt';
import { textIn } from '#source/client/forms/written-form';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { readNotes, readProof } from '#source/client/tree-changes/edit-fields';
import { chosenRelation, relationsOf } from '#source/client/tree-changes/relation-fields';

export const MISSING_FIELD = 'edit-doubt-missing';
export const PARENTAGE_FIELD = 'edit-parentage';
export const REASON_FIELD = 'edit-doubt-reason';

export function readNotesWithDoubt(form: WrittenForm, person: Person | null): NotesAnswer {
  const notes = readNotes(form);
  if (!isDoubtful(form)) {
    return { notes, problem: null };
  }
  const reason = textIn(form, REASON_FIELD);
  if (reason.length === 0) {
    const problem = treeChangesTexts.doubtReasonMissing;
    return { notes, problem: { change: null, field: REASON_FIELD, problem } };
  }
  const doubt = { missing: textIn(form, MISSING_FIELD), reason };
  const known = person == null ? null : parentsNote(person);
  const isSame = JSON.stringify(writtenDoubt(known)) === JSON.stringify(doubt);
  const note = isSame && known != null ? known : confidenceTexts.doubtNote(doubt);
  const others = notes.filter((other) => other !== known);
  return { notes: [note, ...others], problem: null };
}

function isDoubtful(form: WrittenForm): boolean {
  const relation = chosenRelation(form);
  const hasParentage = relation == null || relationsOf.parentage.includes(relation);
  return hasParentage && readProof(form, PARENTAGE_FIELD) === Proof.PROBABLE;
}

export function writtenDoubt(note: string | null): ReturnType<typeof confidenceTexts.doubtIn> {
  return note == null ? { missing: '', reason: '' } : confidenceTexts.doubtIn(note);
}

type NotesAnswer = { notes: ReadonlyArray<string>; problem: FormProblem | null };
