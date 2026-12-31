import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { personAddress } from '#source/client/app/page-address';
import { viewState } from '#source/client/app/view-state';
import { showPerson } from '#source/client/context-menu/show-person';
import { closeDates } from '#source/client/family-dates/dates-dialog';
import { personOf } from '#source/client/family/family-store';
import { closeKinship } from '#source/client/kinship-dialog/kinship-dialog';
import { closeTree3D, isTree3DOpen } from '#source/client/scenes/tree-3d/tree-3d';
import { chooseInTree } from '#source/client/scenes/tree-3d/tree-flight';
import { closeStories } from '#source/client/stories/stories-dialog';
import { contextMenuCopy, viewingAsText } from '#source/client/texts/context-menu-texts';

export enum PersonAction {
  KINSHIP = 'kinship',
  LINK = 'link',
  PERSON = 'person',
  SUGGEST = 'suggest',
  TREE_3D = 'tree3D',
  VIEW_AS = 'viewAs',
}

export function copyPersonLink(id: string): void {
  const address = personAddress(id);
  copyAddress(address).catch(() => {
    pageAction('showNotice')(address);
  });
}

export function runPersonAction(action: PersonAction, id: string): void {
  switch (action) {
    case PersonAction.KINSHIP:
      closeDialogs();
      pageAction('openKinship')(id);
      break;
    case PersonAction.LINK:
      copyPersonLink(id);
      break;
    case PersonAction.PERSON:
      closeDialogs();
      showPerson(id);
      break;
    case PersonAction.SUGGEST:
      closeDialogs();
      pageAction('openSuggestion')(id);
      break;
    case PersonAction.TREE_3D:
      showInTree3D(id);
      break;
    case PersonAction.VIEW_AS:
      closeDialogs();
      viewAs(id);
      break;
  }
}

export function viewAs(id: string): void {
  const previous = viewState.rootId;
  pageAction('setRootPerson')(id);
  pageAction('showNotice')(viewingAsText(personOf(id).name), () => {
    viewState.selectedId = null;
    pageAction('renderPanel')();
    pageAction('setRootPerson')(previous);
  });
}

function closeDialogs(): void {
  closeTree3D();
  closeWindow(WindowName.TIMELINE);
  closeKinship();
  closeDates();
  closeStories();
}

async function copyAddress(address: string): Promise<void> {
  await navigator.clipboard.writeText(address);
  pageAction('showNotice')(contextMenuCopy.linkCopied);
}

function showInTree3D(id: string): void {
  if (isTree3DOpen()) {
    chooseInTree(id);
    return;
  }
  closeDialogs();
  pageAction('openTree3D')(id);
}
