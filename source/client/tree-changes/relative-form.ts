import type { Person } from '#source/client/family/family-types';
import type { WrittenForm } from '#source/client/forms/written-form';
import type { AddedPerson, PersonFacts } from '#source/client/tree-changes/change-types';
import type { EditContext } from '#source/client/tree-changes/edit-context';
import type { Option } from '#source/client/tree-changes/edit-fields';
import type { FormAnswer, FormProblem } from '#source/client/tree-changes/form-answer';
import { isKnownPerson, personOf } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { childIds, partnerIds } from '#source/client/family/relatives';
import { isMarkedIn, textIn, writtenForm } from '#source/client/forms/written-form';
import { elementOf } from '#source/client/page/dom';
import {
  parentageProofNames,
  relationNames,
  treeChangesTexts,
} from '#source/client/texts/tree-changes-texts';
import { ChangeKind, FactField, Relation } from '#source/client/tree-changes/change-types';
import {
  doubtFieldsHtml,
  PARENTAGE_FIELD,
  readNotesWithDoubt,
} from '#source/client/tree-changes/doubt-fields';
import { suggestedNotes } from '#source/client/tree-changes/edit-context';
import {
  checkboxHtml,
  factFieldsHtml,
  nameHtml,
  notesHtml,
  proofFieldHtml,
  readProof,
  readSex,
  selectHtml,
  sexFieldHtml,
} from '#source/client/tree-changes/edit-fields';
import { emptyFact } from '#source/client/tree-changes/person-facts';
import { readNamedFacts } from '#source/client/tree-changes/read-facts';
import {
  chosenRelation,
  parentRelations,
  RELATION_FIELD,
  relationsOf,
} from '#source/client/tree-changes/relation-fields';
import { toldParent } from '#source/client/tree-changes/told-answer';
import { readFact } from '#source/client/tree-changes/written-facts';

const ADDED_ID_FIELD = 'edit-added-id';
const blankRelative = { isDeceased: false, name: '', relation: Relation.CHILD };
const shownFields = [FactField.BIRTH, FactField.DEATH];

export function readRelativeForm(
  form: WrittenForm,
  { person, suggestion }: EditContext,
  today: Date,
): FormAnswer {
  const {
    facts,
    name,
    problem: writtenProblem,
  } = readNamedFacts(form, { beforeOf: () => emptyFact, fields: shownFields, suggestion, today });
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

export function relativeFormHtml({ person, suggestion }: EditContext): string {
  const partners = partnerIds(person.id).map((id): Option => [id, personOf(id).name]);
  const [onlyPartner = null] = partners.length === 1 ? partners : [];
  const [onlyPartnerId = ''] = onlyPartner ?? [];
  const { isDeceased, name, relation: chosen } = toldParent(suggestion) ?? blankRelative;
  const facts = shownFields.map((field) => factFieldsHtml(field, readFact(emptyFact), false));
  return [
    `<input data-element="${ADDED_ID_FIELD}" type="hidden" value="added-${crypto.randomUUID()}" />`,
    selectHtml({
      chosen,
      label: treeChangesTexts.relation,
      name: RELATION_FIELD,
      options: openRelations(person).map((relation) => [relation, relationNames[relation]]),
    }),
    nameHtml(name),
    sexFieldHtml(null, relationAttribute(relationsOf.sex)),
    selectHtml({
      attributes: relationAttribute(relationsOf.otherParent),
      chosen: onlyPartnerId,
      label: treeChangesTexts.otherParent,
      name: 'edit-other-parent',
      options: [...partners, ['', treeChangesTexts.unknown]],
    }),
    checkboxHtml(
      'edit-couple',
      treeChangesTexts.couple,
      relationAttribute(hasOneParent(person) ? relationsOf.couple : []),
    ),
    checkboxHtml('edit-deceased', treeChangesTexts.dead, '', isDeceased),
    facts.join(''),
    `<p class="hint">${treeChangesTexts.placeHint}</p>`,
    proofFieldHtml(PARENTAGE_FIELD, treeChangesTexts.parentage, Proof.FAMILY, {
      attributes: relationAttribute(relationsOf.parentage),
      names: parentageProofNames,
    }),
    doubtFieldsHtml(null),
    notesHtml(suggestedNotes(suggestion), treeChangesTexts.notes),
  ].join('');
}

export function showRelationFields(): void {
  const form = elementOf('edit-form', HTMLFormElement);
  const relation = chosenRelation(writtenForm(form)) ?? Relation.CHILD;
  for (const field of form.querySelectorAll<HTMLElement>('[data-relations]')) {
    field.hidden = !(field.dataset.relations ?? '').split(' ').includes(relation);
  }
}

function hasOneParent({ father, mother }: Person): boolean {
  return (father == null) !== (mother == null);
}

function openRelations({ father, mother }: Person): ReadonlyArray<Relation> {
  return [
    [Relation.CHILD],
    father == null ? [Relation.FATHER] : [],
    mother == null ? [Relation.MOTHER] : [],
    [Relation.SIBLING, Relation.SPOUSE, Relation.COMPANION],
  ].flat();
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

function relationAttribute(relations: ReadonlyArray<Relation>): string {
  return `data-relations="${relations.join(' ')}"`;
}

type FamilyPlace = { isCouple: boolean; otherParentId: string | null; relation: Relation };

type ReadDetails = { facts: PersonFacts; name: string; notes: ReadonlyArray<string> };
