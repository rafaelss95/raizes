import { currentPermissions, currentProfile } from '#source/client/access/access-role';
import { showAdminMarks } from '#source/client/access/admin-badge';
import { showEditRight } from '#source/client/access/edit-right';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { showAdminMenu } from '#source/client/controls/admin-menu';
import { isOwnerProfile } from '#source/infrastructure/access-profile';

export function showRole(): void {
  const { canEdit, canSend } = currentPermissions();
  const root = document.documentElement;
  showAdminMenu();
  showEditRight(viewState.selectedId);
  root.toggleAttribute('data-is-owner', isOwnerProfile(currentProfile()));
  root.toggleAttribute('data-edits-directly', canEdit);
  root.toggleAttribute('data-no-suggestions', !canSend);
  showAdminMarks();
  if (viewState.selectedId != null) {
    pageAction('renderPanel')();
  }
}
