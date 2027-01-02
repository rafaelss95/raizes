import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';

export function closeOpenPerson(): void {
  if (viewState.selectedId != null) {
    viewState.selectedId = null;
    pageAction('renderPanel')();
  }
}
