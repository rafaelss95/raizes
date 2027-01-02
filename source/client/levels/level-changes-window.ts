import { showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { LevelChangesScreen } from '#source/client/features/levels/level-changes-screen';
import { registerScreen } from '#source/client/windows/register-screen';

export function startLevelChanges(): void {
  registerPageActions({ openLevelChanges: () => showWindow(WindowName.LEVEL_CHANGES, '') });
  registerScreen({ name: WindowName.LEVEL_CHANGES, screen: LevelChangesScreen });
}
