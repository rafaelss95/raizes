import type { Person } from '#source/client/family/family-types';
import type { AddedPerson, PersonFacts } from '#source/client/tree-changes/change-types';
import type { EditContext } from '#source/client/tree-changes/edit-context';
import type { Option } from '#source/client/tree-changes/edit-fields';
import type { FormAnswer, FormProblem } from '#source/client/tree-changes/form-answer';
import { isKnownPerson, personOf } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { childIds, partnerIds } from '#source/client/family/relatives';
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
  readChecked,
  readProof,
  readSex,
  readText,
  selectHtml,
  sexFieldHtml,
} from '#source/client/tree-changes/edit-fields';
import { emptyFact } from '#source/client/tree-changes/person-facts';
import { relationOrNull } from '#source/client/tree-changes/read-change';
import { readFacts, readName } from '#source/client/tree-changes/read-facts';
import { toldParent } from '#source/client/tree-changes/told-answer';
import { readFact } from '#source/client/tree-changes/written-facts';

const ADDED_ID_FIELD = 'edit-added-id';
const blankRelative = { isDeceased: false, name: '', relation: Relation.CHILD };
const parentRelations = new Set([Relation.FATHER, Relation.MOTHER]);
const RELATION_FIELD = 'edit-relation';
const shownFields = [FactField.BIRTH, FactField.DEATH];
const relationsOf = {
  couple: [Relation.FATHER, Relation.MOTHER],
  otherParent: [Relation.CHILD],
  parentage: [Relation.CHILD, Relation.FATHER, Relation.MOTHER, Relation.SIBLING],
  sex: [Relation.CHILD, Relation.COMPANION, Relation.SIBLING, Relation.SPOUSE],
};

export function readRelativeForm({ person, suggestion }: EditContext, today: Date): FormAnswer {
  const { name, problem: nameProblem } = readName();
  const { facts, problem: factProblem } = readFacts({
    beforeOf: () => emptyFact,
    fields: shownFields,
    suggestion,
    today,
  });
  const place = placeInFamily();
  const { notes, problem: doubtProblem } = readNotesWithDoubt(null);
  const problem = nameProblem ?? factProblem ?? parentProblem(person, place) ?? doubtProblem;
  return (
    problem ?? {
      change: {
        ...place,
        kind: ChangeKind.ADDITION,
        person: readPerson(name, facts, notes),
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
  const relation = chosenRelation();
  for (const field of form.querySelectorAll<HTMLElement>('[data-relations]')) {
    field.hidden = !(field.dataset.relations ?? '').split(' ').includes(relation);
  }
}

function chosenRelation(): Relation {
  return relationOrNull(elementOf(RELATION_FIELD, HTMLSelectElement).value) ?? Relation.CHILD;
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

function placeInFamily(): FamilyPlace {
  const relation = chosenRelation();
  const { value } = elementOf('edit-other-parent', HTMLSelectElement);
  return {
    isCouple: parentRelations.has(relation) && readChecked('edit-couple'),
    otherParentId: relation === Relation.CHILD && isKnownPerson(value) ? value : null,
    relation,
  };
}

function readPerson(name: string, facts: PersonFacts, notes: ReadonlyArray<string>): AddedPerson {
  const relation = chosenRelation();
  return {
    facts,
    id: readText(ADDED_ID_FIELD),
    isDeceased: readChecked('edit-deceased') || (facts.death?.text ?? '').length > 0,
    name,
    notes,
    parentageProof: relationsOf.parentage.includes(relation) ? readProof(PARENTAGE_FIELD) : null,
    sex: parentRelations.has(relation) ? null : readSex(),
  };
}

function relationAttribute(relations: ReadonlyArray<Relation>): string {
  return `data-relations="${relations.join(' ')}"`;
}

type FamilyPlace = { isCouple: boolean; otherParentId: string | null; relation: Relation };
