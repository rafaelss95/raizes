import { StorageKey, storeText } from '#source/client/app/browser-storage';
import { closedWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { rememberViewer } from '#source/client/app/start-person';
import { viewState } from '#source/client/app/view-state';
import { family } from '#source/client/family/family-store';
import { comparePeople, isPersonMatch } from '#source/client/family/people-list';
import { isLinkToView, welcomeVisitor } from '#source/client/tour/tour-memory';

export enum StartQuestion {
  VIEWER = 'viewer',
  VIEWPOINT = 'viewpoint',
}

export function choosePerson(id: string, question: StartQuestion): void {
  closedWindow(WindowName.VIEW_AS);
  switch (question) {
    case StartQuestion.VIEWER:
      rememberViewer(id);
      storeText(StorageKey.AUTHOR, null);
      break;
    case StartQuestion.VIEWPOINT:
      break;
  }
  viewState.selectedId = null;
  pageAction('renderPanel')();
  pageAction('setRootPerson')(id);
  pageAction('updateFiltersBadge')();
  if (isLinkToView()) {
    welcomeVisitor();
  } else {
    pageAction('showOpening')(welcomeVisitor);
  }
}

export function peopleToStart(search: string, question: StartQuestion): ReadonlyArray<string> {
  return family()
    .people.filter(
      ({ id, isDeceased, isPlaceholder }) =>
        isPlaceholder !== true &&
        (question === StartQuestion.VIEWPOINT || isDeceased !== true) &&
        isPersonMatch(id, search),
    )
    .toSorted(comparePeople)
    .map(({ id }) => id);
}
