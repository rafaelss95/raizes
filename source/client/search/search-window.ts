import { WindowName } from '#source/client/app/open-windows';
import { SearchScreen } from '#source/client/features/search/search-screen';
import { registerScreen } from '#source/client/windows/register-screen';

export function startSearch(): void {
  registerScreen({ name: WindowName.SEARCH, screen: SearchScreen });
}
