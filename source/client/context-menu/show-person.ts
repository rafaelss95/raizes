import { pageAction } from '#source/client/app/page-actions';
import { ViewId, viewState } from '#source/client/app/view-state';

export function showPerson(id: string): void {
  pageAction('openPerson')(id);
  const viewsWithSelection = new Set([ViewId.GENERATIONS]);
  if (viewsWithSelection.has(viewState.view)) {
    pageAction('selectPerson')(id);
  }
}
