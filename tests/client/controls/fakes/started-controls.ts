import type { Mock } from 'vitest';
import { vi } from 'vitest';
import type { PageActions } from '#source/client/app/page-actions';
import type { ControlsPageLook } from '#tests/client/controls/fakes/controls-page';
import { registerPageActions } from '#source/client/app/page-actions';
import { loadStartPerson } from '#source/client/app/start-person';
import { Reach, ViewId, viewState } from '#source/client/app/view-state';
import { startControls } from '#source/client/controls/start-controls';
import { setFamily } from '#source/client/family/family-store';
import { showControlsPage } from '#tests/client/controls/fakes/controls-page';
import { sampleFamily } from '#tests/support/sample-family';

export function startSampleControls({
  hostname = 'localhost',
  ...look
}: SampleLook = {}): StubbedActions {
  showControlsPage(look);
  setFamily(sampleFamily);
  resetViewState(hostname);
  const actions = stubbedActions();
  registerPageActions(actions);
  startControls();
  return actions;
}

function resetViewState(hostname: string): void {
  Object.assign(viewState, {
    branches: ['lago', 'bosque'],
    highlight: null,
    legendFilter: null,
    query: '',
    reach: Reach.DIRECT,
    rootId: 'child',
    selectedId: null,
    view: ViewId.CANOPY,
  });
  loadStartPerson(hostname);
}

function stubbedActions(): StubbedActions {
  return {
    clearFanFamily: vi.fn<PageActions['clearFanFamily']>(),
    focusRoot: vi.fn<PageActions['focusRoot']>(),
    frameView: vi.fn<PageActions['frameView']>(),
    hasMapMoved: vi.fn<PageActions['hasMapMoved']>(() => false),
    highlightFanFamilies: vi.fn<PageActions['highlightFanFamilies']>(),
    isFanFamilyChosen: vi.fn<PageActions['isFanFamilyChosen']>(() => false),
    moveView: vi.fn<PageActions['moveView']>(),
    openBirthdays: vi.fn<PageActions['openBirthdays']>(),
    openDocumentList: vi.fn<PageActions['openDocumentList']>(),
    openJourney: vi.fn<PageActions['openJourney']>(),
    openKinship: vi.fn<PageActions['openKinship']>(),
    openPerson: vi.fn<PageActions['openPerson']>(),
    openShare: vi.fn<PageActions['openShare']>(),
    openTimeline: vi.fn<PageActions['openTimeline']>(),
    openTree3D: vi.fn<PageActions['openTree3D']>(),
    redrawWithMotion: vi.fn<PageActions['redrawWithMotion']>((change) => {
      change();
    }),
    render: vi.fn<PageActions['render']>(),
    renderPanel: vi.fn<PageActions['renderPanel']>(),
    runSearch: vi.fn<PageActions['runSearch']>(),
    setRootPerson: vi.fn<PageActions['setRootPerson']>(),
    showOpening: vi.fn<PageActions['showOpening']>((onClose) => {
      onClose();
    }),
    updateHighlight: vi.fn<PageActions['updateHighlight']>(),
    viewScale: vi.fn<PageActions['viewScale']>(() => 1),
    zoomAt: vi.fn<PageActions['zoomAt']>(),
  };
}

export type StubbedActions = { [name in StubbedName]: Mock<PageActions[name]> };

type StubbedName =
  | 'clearFanFamily'
  | 'focusRoot'
  | 'frameView'
  | 'hasMapMoved'
  | 'highlightFanFamilies'
  | 'isFanFamilyChosen'
  | 'moveView'
  | 'openBirthdays'
  | 'openDocumentList'
  | 'openJourney'
  | 'openKinship'
  | 'openPerson'
  | 'openShare'
  | 'openTimeline'
  | 'openTree3D'
  | 'redrawWithMotion'
  | 'render'
  | 'renderPanel'
  | 'runSearch'
  | 'setRootPerson'
  | 'showOpening'
  | 'updateHighlight'
  | 'viewScale'
  | 'zoomAt';

type SampleLook = ControlsPageLook & { hostname?: string };
