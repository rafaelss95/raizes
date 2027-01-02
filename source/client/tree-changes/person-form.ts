import type { Person } from '#source/client/family/family-types';
import type { WrittenForm } from '#source/client/forms/written-form';
import type { FamilySuggestion } from '#source/client/suggestions/suggestions-client';
import type { Edit, PersonEdit, PersonValues } from '#source/client/tree-changes/change-types';
import type { EditContext } from '#source/client/tree-changes/edit-context';
import type { FormAnswer } from '#source/client/tree-changes/form-answer';
import type { WrittenFact } from '#source/client/tree-changes/written-facts';
import { personOf } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { parentsNote } from '#source/client/family/link-doubt';
import { parentIds, partnerIds } from '#source/client/family/relatives';
import { isMarkedIn } from '#source/client/forms/written-form';
import { parentageProofNames, treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { ChangeKind, FactField } from '#source/client/tree-changes/change-types';
import { valuesOf } from '#source/client/tree-changes/changed-family';
import { builtFamily } from '#source/client/tree-changes/changes-store';
import {
  doubtFieldsHtml,
  PARENTAGE_FIELD,
  readNotesWithDoubt,
} from '#source/client/tree-changes/doubt-fields';
import {
  defaultSource,
  suggestedBirthday,
  suggestedNotes,
} from '#source/client/tree-changes/edit-context';
import {
  checkboxHtml,
  factFieldsHtml,
  nameHtml,
  notesHtml,
  proofFieldHtml,
  readNotes,
  readProof,
  readSex,
  sexFieldHtml,
} from '#source/client/tree-changes/edit-fields';
import { godparentFieldsHtml, readGodparents } from '#source/client/tree-changes/godparent-fields';
import { noteChanges } from '#source/client/tree-changes/note-changes';
import { factOf } from '#source/client/tree-changes/person-facts';
import { readNamedFacts } from '#source/client/tree-changes/read-facts';
import { toldFactField, withToldAnswer } from '#source/client/tree-changes/told-answer';
import { readFact } from '#source/client/tree-changes/written-facts';

const shownFields = [FactField.BIRTH, FactField.BAPTISM, FactField.MARRIAGE, FactField.DEATH];
const sameNotes = { added: [], edited: [], removed: [] };

export function personFormHtml({ person, suggestion }: EditContext): string {
  const facts = shownFields.map((field) => {
    const known = readFact(factOf(person, field));
    const suggested = suggestedFact(field, known, suggestion);
    return factFieldsHtml(field, suggested ?? known, suggested != null);
  });
  const hasParents = parentIds(person.id).length > 0;
  return [
    nameHtml(person.name),
    sexFieldHtml(person.sex ?? null),
    person.isDeceased === true ? '' : checkboxHtml('edit-deceased', treeChangesTexts.dead),
    facts.join(''),
    godparentFieldsHtml(person),
    `<p class="hint">${treeChangesTexts.placeHint}</p>`,
    hasParents
      ? `${proofFieldHtml(PARENTAGE_FIELD, treeChangesTexts.parentage, shownParentage(person), { names: parentageProofNames })}<p class="hint">${treeChangesTexts.parentageHint}</p>${doubtFieldsHtml(person)}`
      : '',
    notesHtml([shownNotes(person), suggestedNotes(suggestion)].flat(), treeChangesTexts.notes),
  ].join('');
}

export function readPersonForm(
  form: WrittenForm,
  { person, suggestion }: EditContext,
  today: Date,
): FormAnswer {
  const {
    facts,
    name,
    problem: writtenProblem,
  } = readNamedFacts(form, {
    beforeOf: (field) => factOf(person, field),
    fields: shownFields,
    suggestion,
    today,
  });
  const hasParents = parentIds(person.id).length > 0;
  const { notes: writtenNotes, problem: doubtProblem } = hasParents
    ? readNotesWithDoubt(form, person)
    : { notes: readNotes(form), problem: null };
  const { godparents, problem: godparentProblem } = readGodparents(form, person);
  const problem = writtenProblem ?? godparentProblem ?? doubtProblem;
  if (problem != null) {
    return problem;
  }
  const values = {
    ...changedDetails(form, person, name),
    ...(godparents != null && { godparents }),
    facts,
  };
  const notes = noteChanges(person.notes, writtenNotes);
  const isChanged =
    Object.keys(values).length > 1 ||
    Object.keys(facts).length > 0 ||
    Object.values(notes).flat().length > 0;
  return isChanged
    ? { change: editOf(person, values, notes), field: null, problem: null }
    : { change: null, field: null, problem: treeChangesTexts.withoutChanges };
}

function birthdayFact(known: WrittenFact, date: string, source: string): WrittenFact {
  return { ...known, date, proof: Proof.FAMILY, source };
}

function changedDetails(
  form: WrittenForm,
  person: Person,
  name: string,
): Omit<PersonValues, 'facts'> {
  const isDeceased = person.isDeceased !== true && isMarkedIn(form, 'edit-deceased');
  const parentage = parentIds(person.id).length === 0 ? null : readProof(form, PARENTAGE_FIELD);
  const sex = readSex(form);
  return {
    ...(isDeceased && { isDeceased }),
    ...(name !== person.name && { name }),
    ...(parentage != null && parentage !== shownParentage(person) && { parentageProof: parentage }),
    ...(sex !== (person.sex ?? null) && { sex }),
  };
}

function editOf(person: Person, values: PersonValues, notes: PersonEdit['notes']): Edit {
  const { marriage } = values.facts;
  const spouse = marriage == null ? null : spouseOfMarriage(person);
  const people = [personEdit(person, values, notes)];
  if (marriage != null && spouse != null) {
    people.push(personEdit(spouse, { facts: { marriage } }, sameNotes));
  }
  return { kind: ChangeKind.EDIT, people };
}

function personEdit({ id }: Person, values: PersonValues, notes: PersonEdit['notes']): PersonEdit {
  const built = builtFamily().people.find((other) => other.id === id) ?? personOf(id);
  return { base: valuesOf(built, values), notes, personId: id, values };
}

function shownNotes(person: Person): ReadonlyArray<string> {
  const isDoubtful = parentIds(person.id).length > 0 && shownParentage(person) === Proof.PROBABLE;
  const doubt = isDoubtful ? parentsNote(person) : null;
  return person.notes.filter((note) => note !== doubt);
}

function shownParentage({ parentageProof, proof }: Person): Proof {
  return parentageProof ?? proof;
}

function suggestedFact(
  field: FactField,
  known: WrittenFact,
  suggestion: FamilySuggestion | null,
): WrittenFact | null {
  if (suggestion != null && toldFactField(suggestion) === field) {
    return withToldAnswer(known, suggestion, new Date());
  }
  const birthday = suggestedBirthday(suggestion);
  return field === FactField.BIRTH && birthday != null
    ? birthdayFact(known, birthday, defaultSource(suggestion))
    : null;
}

function spouseOfMarriage({ id, marriage }: Person): Person | null {
  const partners = partnerIds(id).map((partner) => personOf(partner));
  const [only = null] = partners.length === 1 ? partners : [];
  return (
    partners.find((partner) => marriage != null && partner.marriage === marriage) ??
    (only?.marriage == null ? only : null)
  );
}
