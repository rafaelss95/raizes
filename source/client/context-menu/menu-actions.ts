import { canEditPerson } from '#source/client/access/edit-right';
import { currentStartPersonId } from '#source/client/app/start-person';
import { viewState } from '#source/client/app/view-state';
import { PersonAction } from '#source/client/context-menu/person-action';
import { isGuest } from '#source/client/family/family-store';
import { childIds, parentIds, partnerIds } from '#source/client/family/relatives';
import { canBeAbsent } from '#source/client/scenes/absence/absent-family';
import { currentTree } from '#source/client/scenes/tree-3d/open-tree';
import { peopleInTree3D } from '#source/client/scenes/tree-3d/tree-shape';

export function panelActions(id: string): ReadonlyArray<PersonAction> {
  const hasChildren = childIds(id).length > 0;
  const hasFamily = hasChildren || parentIds(id).length + partnerIds(id).length > 0;
  return [
    hasFamily ? PersonAction.FAMILY_SHEET : [],
    hasChildren ? PersonAction.DESCENDANTS : [],
    canBeAbsent(id) ? PersonAction.ABSENCE : [],
    isGuest() ? [] : PersonAction.DOSSIER,
    PersonAction.LINK,
  ].flat();
}

export function treeActions(id: string): ReadonlyArray<PersonAction> {
  const { rootId } = viewState;
  const isInTree3D = peopleInTree3D(rootId).has(id) && currentTree()?.chosen?.id !== id;
  return [
    isInTree3D ? PersonAction.TREE_3D : [],
    PersonAction.LINK,
    id === currentStartPersonId() ? [] : PersonAction.KINSHIP,
    isGuest() || canEditPerson(id) ? [] : PersonAction.SUGGEST,
    id === rootId ? [] : PersonAction.VIEW_AS,
    PersonAction.PERSON,
  ].flat();
}
