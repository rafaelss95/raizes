import type { Person } from '#source/client/family/family-types';
import type { AddedPerson, PersonFacts } from '#source/client/tree-changes/change-types';
import type { EditContext } from '#source/client/tree-changes/edit-context';
import type { Option } from '#source/client/tree-changes/edit-fields';
import type { FormAnswer } from '#source/client/tree-changes/form-answer';
import { isKnownPerson, personOf } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { partnerIds } from '#source/client/family/relatives';
import { elementOf } from '#source/client/page/dom';
import { relationNames, treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { ChangeKind, FactField, Relation } from '#source/client/tree-changes/change-types';
import { suggestedNotes } from '#source/client/tree-changes/edit-context';
import {
  checkboxHtml,
  factFieldsHtml,
  nameHtml,
  notesHtml,
  proofFieldHtml,
  readChecked,
  readNotes,
  readProof,
  readSex,
  selectHtml,
  sexFieldHtml,
} from '#source/client/tree-changes/edit-fields';
import { emptyFact } from '#source/client/tree-changes/person-facts';
import { relationOrNull } from '#source/client/tree-changes/read-change';
import { readFacts, readName } from '#source/client/tree-changes/read-facts';
import { readFact } from '#source/client/tree-changes/written-facts';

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
  const problem = nameProblem ?? factProblem;
  return (
    problem ?? {
      change: {
        ...placeInFamily(),
        kind: ChangeKind.ADDITION,
        person: readPerson(name, facts),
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
  const facts = shownFields.map((field) => factFieldsHtml(field, readFact(emptyFact), false));
  return [
    selectHtml({
      chosen: Relation.CHILD,
      label: treeChangesTexts.relation,
      name: RELATION_FIELD,
      options: openRelations(person).map((relation) => [relation, relationNames[relation]]),
    }),
    nameHtml(''),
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
    checkboxHtml('edit-deceased', treeChangesTexts.dead),
    facts.join(''),
    `<p class="hint">${treeChangesTexts.placeHint}</p>`,
    proofFieldHtml(
      'edit-parentage',
      treeChangesTexts.parentage,
      Proof.FAMILY,
      relationAttribute(relationsOf.parentage),
    ),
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

function placeInFamily(): FamilyPlace {
  const relation = chosenRelation();
  const { value } = elementOf('edit-other-parent', HTMLSelectElement);
  return {
    isCouple: parentRelations.has(relation) && readChecked('edit-couple'),
    otherParentId: relation === Relation.CHILD && isKnownPerson(value) ? value : null,
    relation,
  };
}

function readPerson(name: string, facts: PersonFacts): AddedPerson {
  const relation = chosenRelation();
  return {
    facts,
    id: `added-${crypto.randomUUID()}`,
    isDeceased: readChecked('edit-deceased') || (facts.death?.text ?? '').length > 0,
    name,
    notes: readNotes(),
    parentageProof: relationsOf.parentage.includes(relation) ? readProof('edit-parentage') : null,
    sex: parentRelations.has(relation) ? null : readSex(),
  };
}

function relationAttribute(relations: ReadonlyArray<Relation>): string {
  return `data-relations="${relations.join(' ')}"`;
}

type FamilyPlace = { isCouple: boolean; otherParentId: string | null; relation: Relation };
