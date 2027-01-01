import { canEditPerson } from '#source/client/access/edit-right';
import { pageAction } from '#source/client/app/page-actions';

export function contribute(personId: string): void {
  if (canEditPerson(personId)) {
    pageAction('openRelative')(personId);
  } else {
    pageAction('openSuggestion')(personId);
  }
}
