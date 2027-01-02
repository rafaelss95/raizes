import type { Person } from '#source/client/family/family-types';
import type { WrittenForm } from '#source/client/forms/written-form';
import { textIn } from '#source/client/forms/written-form';
import { Relation } from '#source/client/tree-changes/change-types';
import { relationOrNull } from '#source/client/tree-changes/read-change';

export const RELATION_FIELD = 'edit-relation';
export const parentRelations: ReadonlySet<Relation> = new Set([Relation.FATHER, Relation.MOTHER]);
export const relationsOf = {
  couple: [Relation.FATHER, Relation.MOTHER],
  otherParent: [Relation.CHILD],
  parentage: [Relation.CHILD, Relation.FATHER, Relation.MOTHER, Relation.SIBLING],
  sex: [Relation.CHILD, Relation.COMPANION, Relation.SIBLING, Relation.SPOUSE],
};

export function chosenRelation(form: WrittenForm): Relation | null {
  return relationOrNull(textIn(form, RELATION_FIELD));
}

export function hasOneParent({ father, mother }: Person): boolean {
  return (father == null) !== (mother == null);
}

export function openRelations({ father, mother }: Person): ReadonlyArray<Relation> {
  return [
    [Relation.CHILD],
    father == null ? [Relation.FATHER] : [],
    mother == null ? [Relation.MOTHER] : [],
    [Relation.SIBLING, Relation.SPOUSE, Relation.COMPANION],
  ].flat();
}
