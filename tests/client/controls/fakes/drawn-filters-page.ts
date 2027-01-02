import type { Mock } from 'vitest';
import { onTestFinished, vi } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { registerPageActions } from '#source/client/app/page-actions';
import { leaveRoot } from '#source/client/app/react-root';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { openingConfirmations } from '#source/client/controls/confirmation-filter';
import { releaseView, startDrawerSpace } from '#source/client/controls/drawer-space';
import { startDrawnFilters } from '#source/client/controls/drawn-filters';
import { updateFiltersBadge } from '#source/client/controls/filters-badge';
import { startFiltersDrawer } from '#source/client/controls/filters-drawer';
import { allBranchIds } from '#source/client/family/branches';
import { setFamily } from '#source/client/family/family-store';
import { anyTrait } from '#source/client/family/person-traits';
import { elementOf } from '#source/client/page/dom';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';

export async function pressFiltersButton(): Promise<void> {
  await settled(() => elementOf('filters-button', HTMLElement).click());
}

export async function showDrawnFilters({
  family,
  isSmallScreen = false,
  view = ViewId.CANOPY,
}: DrawnFiltersLook): Promise<FilterActions> {
  showScreenPage({ isSmallScreen });
  setFamily(family);
  Object.assign(viewState, {
    branches: allBranchIds(),
    confirmations: openingConfirmations,
    reach: Reach.DIRECT,
    selectedId: null,
    traits: anyTrait,
    view,
  });
  const actions = filterActions();
  registerPageActions(actions);
  releaseView();
  const place = elementOf('filters-place', HTMLElement);
  onTestFinished(() => settled(() => leaveRoot(place)));
  await settled(() => {
    startDrawerSpace();
    startFiltersDrawer();
    updateFiltersBadge();
    startDrawnFilters();
  });
  return actions;
}

function filterActions(): FilterActions {
  return {
    clearFanFamily: vi.fn<() => void>(),
    frameView: vi.fn<() => void>(),
    highlightFanFamilies: vi.fn<() => void>(),
    isFanFamilyChosen: vi.fn<() => boolean>(() => false),
    moveView: vi.fn<() => void>(),
    redrawWithMotion: vi.fn<(change: () => void) => void>((change) => change()),
    renderPanel: vi.fn<() => void>(),
    showToast: vi.fn<(text: string) => void>(),
    syncControls: vi.fn<() => void>(),
    updateHighlight: vi.fn<() => void>(),
  };
}

type DrawnFiltersLook = { family: Family; isSmallScreen?: boolean; view?: ViewId };

type FilterActions = {
  clearFanFamily: Mock<() => void>;
  frameView: Mock<() => void>;
  highlightFanFamilies: Mock<() => void>;
  isFanFamilyChosen: Mock<() => boolean>;
  moveView: Mock<() => void>;
  redrawWithMotion: Mock<(change: () => void) => void>;
  renderPanel: Mock<() => void>;
  showToast: Mock<(text: string) => void>;
  syncControls: Mock<() => void>;
  updateHighlight: Mock<() => void>;
};
