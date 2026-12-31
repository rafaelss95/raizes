import { vi } from 'vitest';
import type { ElementLook } from '#tests/client/scenes/fakes/element-look';
import type { MemoryStore } from '#tests/support/memory-store';
import { registerPageActions } from '#source/client/app/page-actions';
import { setBuiltFamily } from '#source/client/tree-changes/changes-store';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { controlLike, showControlsPage } from '#tests/client/controls/fakes/controls-page';
import { sampleFamily } from '#tests/support/sample-family';
import { sampleHypotheses } from '#tests/support/sample-hypotheses';

export const treePageActions = {
  openPerson: vi.fn<(id: string) => void>(),
  render: vi.fn<(shouldRefit: boolean) => void>(),
  renderPanel: vi.fn<() => void>(),
  showNotice: vi.fn<(text: string, undo?: () => void) => void>(),
  showToast: vi.fn<(text: string) => void>(),
  syncControls: vi.fn<() => void>(),
  updateFiltersBadge: vi.fn<() => void>(),
};

export function press(look: ElementLook): void {
  controlLike(look).fire('click');
}

export function showTreePage(email: string, store: MemoryStore): void {
  showControlsPage();
  showAddress('');
  setBuiltFamily({ ...sampleFamily, hypotheses: sampleHypotheses }, { entries: [], failure: null });
  serveWorker(email, store);
  registerPageActions(treePageActions);
}
