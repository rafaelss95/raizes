import type { MemoryStore } from '#tests/support/memory-store';
import { startTree } from '#tests/client/tree-changes/fakes/tree-page';
import { showScreenPage } from '#tests/client/windows/screen-page';

export function showTreeScreen(email: string, store: MemoryStore): void {
  showScreenPage();
  startTree(email, store);
}
