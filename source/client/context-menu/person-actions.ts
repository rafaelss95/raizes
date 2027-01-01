import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { personAddress } from '#source/client/app/page-address';
import { viewState } from '#source/client/app/view-state';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { showPerson } from '#source/client/context-menu/show-person';
import { closeDates } from '#source/client/family-dates/dates-window';
import { personOf } from '#source/client/family/family-store';
import { closeKinship } from '#source/client/kinship-window/kinship-window';
import { ReportKind } from '#source/client/scenes/family-reports/report-kind';
import { closeStories } from '#source/client/stories/stories-window';
import { contextMenuCopy, viewingAsText } from '#source/client/texts/context-menu-texts';

export enum PersonAction {
  DESCENDANTS = 'descendants',
  DOSSIER = 'dossier',
  FAMILY_SHEET = 'familySheet',
  KINSHIP = 'kinship',
  LINK = 'link',
  PERSON = 'person',
  SUGGEST = 'suggest',
  TREE_3D = 'tree3D',
  VIEW_AS = 'viewAs',
}

function copyPersonLink(id: string): void {
  const address = personAddress(id);
  copyAddress(address).catch(() => pageAction('showNotice')(address));
}

export function runPersonAction(action: PersonAction, id: string): void {
  switch (action) {
    case PersonAction.DESCENDANTS:
      openReportOf(ReportKind.DESCENDANTS, id);
      break;
    case PersonAction.DOSSIER:
      pageAction('openDossier')(id);
      break;
    case PersonAction.FAMILY_SHEET:
      openReportOf(ReportKind.FAMILY_SHEET, id);
      break;
    case PersonAction.KINSHIP:
      closeWindows();
      pageAction('openKinship')(id);
      break;
    case PersonAction.LINK:
      copyPersonLink(id);
      break;
    case PersonAction.PERSON:
      closeWindows();
      showPerson(id);
      break;
    case PersonAction.SUGGEST:
      closeWindows();
      pageAction('openSuggestion')(id);
      break;
    case PersonAction.TREE_3D:
      closeWindows();
      pageAction('openTree3D')(id);
      break;
    case PersonAction.VIEW_AS:
      closeWindows();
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

function closeWindows(): void {
  closeWindow(WindowName.TIMELINE);
  closeKinship();
  closeDates();
  closeStories();
}

async function copyAddress(address: string): Promise<void> {
  await navigator.clipboard.writeText(address);
  pageAction('showNotice')(contextMenuCopy.linkCopied);
}

function openReportOf(kind: ReportKind, id: string): void {
  pageAction('openReport')([kind, id].join(VALUE_SEPARATOR));
}
