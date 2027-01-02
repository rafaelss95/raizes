import { WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { EditScreen } from '#source/client/features/tree-changes/edit-screen';
import { beginEdit, openEdit, openRelative } from '#source/client/tree-changes/edit-flow';
import { registerScreen } from '#source/client/windows/register-screen';

export function startEdit(): void {
  registerPageActions({ openEdit, openRelative });
  registerScreen({ name: WindowName.EDIT, screen: EditScreen, shownValue: beginEdit });
}
