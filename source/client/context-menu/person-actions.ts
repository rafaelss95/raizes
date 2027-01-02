import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { personAddress } from '#source/client/app/page-address';
import { viewState } from '#source/client/app/view-state';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { PersonAction } from '#source/client/context-menu/person-action';
import { showPerson } from '#source/client/context-menu/show-person';
import { personOf } from '#source/client/family/family-store';
import { closeKinship } from '#source/client/kinship-window/kinship-window';
import { ReportKind } from '#source/client/scenes/family-reports/report-kind';
import { contextMenuCopy, viewingAsText } from '#source/client/texts/context-menu-texts';

const runners = {
  [PersonAction.ABSENCE]: (id): void => pageAction('openAbsence')(id),
  [PersonAction.DESCENDANTS]: (id): void => openReportOf(ReportKind.DESCENDANTS, id),
  [PersonAction.DOSSIER]: (id): void => pageAction('openDossier')(id),
  [PersonAction.FAMILY_SHEET]: (id): void => openReportOf(ReportKind.FAMILY_SHEET, id),
  [PersonAction.KINSHIP]: (id): void => {
    closeWindows();
    pageAction('openKinship')(id);
  },
  [PersonAction.LINK]: (id): void => copyPersonLink(id),
  [PersonAction.PERSON]: (id): void => {
    closeWindows();
    showPerson(id);
  },
  [PersonAction.SUGGEST]: (id): void => {
    closeWindows();
    pageAction('openSuggestion')(id);
  },
  [PersonAction.TREE_3D]: (id): void => {
    closeWindows();
    pageAction('openTree3D')(id);
  },
  [PersonAction.VIEW_AS]: (id): void => {
    closeWindows();
    viewAs(id);
  },
} satisfies Record<PersonAction, (id: string) => void>;

function copyPersonLink(id: string): void {
  const address = personAddress(id);
  copyAddress(address).catch(() => pageAction('showNotice')(address));
}

export function runPersonAction(action: PersonAction, id: string): void {
  runners[action](id);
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
  closeWindow(WindowName.DATES);
  closeWindow(WindowName.STORIES);
}

async function copyAddress(address: string): Promise<void> {
  await navigator.clipboard.writeText(address);
  pageAction('showNotice')(contextMenuCopy.linkCopied);
}

function openReportOf(kind: ReportKind, id: string): void {
  pageAction('openReport')([kind, id].join(VALUE_SEPARATOR));
}
