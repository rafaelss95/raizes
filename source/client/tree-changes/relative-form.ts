import type { Person } from '#source/client/family/family-types';
import type { WrittenForm } from '#source/client/forms/written-form';
import type { AddedPerson, PersonFacts } from '#source/client/tree-changes/change-types';
import type { EditContext } from '#source/client/tree-changes/edit-context';
import type { FormAnswer, FormProblem } from '#source/client/tree-changes/form-answer';
import { isKnownPerson } from '#source/client/family/family-store';
import { childIds } from '#source/client/family/relatives';
import { isMarkedIn, textIn } from '#source/client/forms/written-form';
import { treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { ChangeKind, FactField, Relation } from '#source/client/tree-changes/change-types';
import { PARENTAGE_FIELD, readNotesWithDoubt } from '#source/client/tree-changes/doubt-fields';
import { readProof, readSex } from '#source/client/tree-changes/edit-fields';
import { emptyFact } from '#source/client/tree-changes/person-facts';
import { readNamedFacts } from '#source/client/tree-changes/read-facts';
import {
  chosenRelation,
  parentRelations,
  relationsOf,
} from '#source/client/tree-changes/relation-fields';

export const ADDED_ID_FIELD = 'edit-added-id';
export const relativeFields = [FactField.BIRTH, FactField.DEATH];

export function readRelativeForm(
  form: WrittenForm,
  { person, suggestion }: EditContext,
  today: Date,
): FormAnswer {
  const {
    facts,
    name,
    problem: writtenProblem,
  } = readNamedFacts(form, {
    beforeOf: () => emptyFact,
    fields: relativeFields,
    suggestion,
    today,
  });
  const place = placeInFamily(form);
  const { notes, problem: doubtProblem } = readNotesWithDoubt(form, null);
  const problem = writtenProblem ?? parentProblem(person, place) ?? doubtProblem;
  return (
    problem ?? {
      change: {
        ...place,
        kind: ChangeKind.ADDITION,
        person: readPerson(form, place.relation, { facts, name, notes }),
        relativeId: person.id,
      },
      field: null,
      problem: null,
    }
  );
}

function parentProblem(
  { id, sex }: Person,
  { otherParentId, relation }: FamilyPlace,
): FormProblem | null {
  const isRoleKnown = sex != null || otherParentId != null || childIds(id).length > 0;
  return relation !== Relation.CHILD || isRoleKnown
    ? null
    : { change: null, field: null, problem: treeChangesTexts.parentSexMissing };
}

function placeInFamily(form: WrittenForm): FamilyPlace {
  const relation = chosenRelation(form) ?? Relation.CHILD;
  const value = textIn(form, 'edit-other-parent');
  return {
    isCouple: parentRelations.has(relation) && isMarkedIn(form, 'edit-couple'),
    otherParentId: relation === Relation.CHILD && isKnownPerson(value) ? value : null,
    relation,
  };
}

function readPerson(
  form: WrittenForm,
  relation: Relation,
  { facts, name, notes }: ReadDetails,
): AddedPerson {
  return {
    facts,
    id: textIn(form, ADDED_ID_FIELD),
    isDeceased: isMarkedIn(form, 'edit-deceased') || (facts.death?.text ?? '').length > 0,
    name,
    notes,
    parentageProof: relationsOf.parentage.includes(relation)
      ? readProof(form, PARENTAGE_FIELD)
      : null,
    sex: parentRelations.has(relation) ? null : readSex(form),
  };
}

type FamilyPlace = { isCouple: boolean; otherParentId: string | null; relation: Relation };

type ReadDetails = { facts: PersonFacts; name: string; notes: ReadonlyArray<string> };
