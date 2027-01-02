import { showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { ancestorOrigins, findOrigin } from '#source/client/family/ancestor-origins';
import { OriginsScreen } from '#source/client/features/origins/origins-screen';
import { registerScreen } from '#source/client/windows/register-screen';

export function startOrigins(): void {
  registerPageActions({ openOrigins: (key = '') => showWindow(WindowName.ORIGINS, key) });
  registerScreen({
    name: WindowName.ORIGINS,
    screen: OriginsScreen,
    shownValue: (key) => findOrigin(ancestorOrigins(viewState.rootId), key)?.key ?? '',
  });
}
