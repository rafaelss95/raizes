import { wakeIn } from '#source/client/app/react-root';
import { PageIsland, pageIslands } from '#source/client/features/page-shell/page-islands';
import { elementOf } from '#source/client/page/dom';

export function startPageShell(): void {
  for (const name of Object.values(PageIsland)) {
    wakeIn(elementOf(name, HTMLElement), pageIslands[name]);
  }
}
