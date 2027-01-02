import type { Mock } from 'vitest';
import { vi } from 'vitest';
import type { PageActions } from '#source/client/app/page-actions';
import type { ControlsPageLook } from '#tests/client/controls/fakes/controls-page';
import { watchWindows } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { loadStartPerson } from '#source/client/app/start-person';
import { Reach, ViewId, viewState } from '#source/client/app/view-state';
import { startArchive } from '#source/client/archive/archive-window';
import { startAppearance } from '#source/client/controls/appearance-window';
import { startControls } from '#source/client/controls/start-controls';
import { startTraitFields } from '#source/client/controls/trait-fields';
import { setFamily } from '#source/client/family/family-store';
import { anyTrait } from '#source/client/family/person-traits';
import { startHypothesisForm } from '#source/client/forms/hypothesis-form';
import { startSuggestionForm } from '#source/client/forms/suggestion-form';
import { startQuestions } from '#source/client/questions/questions-window';
import { startStartPicker } from '#source/client/windows/start-picker';
import { showControlsPage } from '#tests/client/controls/fakes/controls-page';
import { sampleFamily } from '#tests/support/sample-family';
import { sampleHypotheses } from '#tests/support/sample-hypotheses';

enum StubbedName {
  CLEAR_FAN_FAMILY = 'clearFanFamily',
  FOCUS_ROOT = 'focusRoot',
  FRAME_VIEW = 'frameView',
  HAS_MAP_MOVED = 'hasMapMoved',
  HIGHLIGHT_FAN_FAMILIES = 'highlightFanFamilies',
  IS_FAN_FAMILY_CHOSEN = 'isFanFamilyChosen',
  LEAVE_PANEL = 'leavePanel',
  MOVE_VIEW = 'moveView',
  OPEN_ALERTS = 'openAlerts',
  OPEN_BACKUPS = 'openBackups',
  OPEN_DATES = 'openDates',
  OPEN_EXPORT = 'openExport',
  OPEN_GLOSSARY = 'openGlossary',
  OPEN_HISTORY = 'openHistory',
  OPEN_JOURNEY = 'openJourney',
  OPEN_KINSHIP = 'openKinship',
  OPEN_ORIGINS = 'openOrigins',
  OPEN_PERSON = 'openPerson',
  OPEN_STORIES = 'openStories',
  OPEN_TIMELINE = 'openTimeline',
  OPEN_TREE_3D = 'openTree3D',
  OPEN_WEEK_SUMMARY = 'openWeekSummary',
  REDRAW_WITH_MOTION = 'redrawWithMotion',
  RENDER = 'render',
  RENDER_PANEL = 'renderPanel',
  SEE_NEWS = 'seeNews',
  SET_ROOT_PERSON = 'setRootPerson',
  SHOW_MENU = 'showMenu',
  SHOW_OPENING = 'showOpening',
  SHOW_PATHS = 'showPaths',
  UPDATE_HIGHLIGHT = 'updateHighlight',
  VIEW_SCALE = 'viewScale',
  ZOOM_AT = 'zoomAt',
}

export function startSampleControls({
  hostname = 'localhost',
  linkedPersonId = null,
  ...look
}: SampleLook = {}): StubbedActions {
  showControlsPage(look);
  setFamily({ ...sampleFamily, hypotheses: sampleHypotheses });
  resetViewState(hostname, linkedPersonId);
  watchWindows(vi.fn<() => void>());
  const actions = stubbedActions();
  registerPageActions(actions);
  startControls();
  startAppearance();
  startArchive();
  startHypothesisForm();
  startStartPicker();
  startSuggestionForm();
  startQuestions();
  startTraitFields();
  return actions;
}

function resetViewState(hostname: string, linkedPersonId: string | null): void {
  Object.assign(viewState, {
    branches: ['lago', 'bosque'],
    confirmations: [],
    highlight: null,
    reach: Reach.DIRECT,
    rootId: 'child',
    selectedId: null,
    traits: anyTrait,
    view: ViewId.CANOPY,
  });
  loadStartPerson(hostname, linkedPersonId);
}

function stubbedActions(): StubbedActions {
  return {
    clearFanFamily: vi.fn<PageActions['clearFanFamily']>(),
    focusRoot: vi.fn<PageActions['focusRoot']>(),
    frameView: vi.fn<PageActions['frameView']>(),
    hasMapMoved: vi.fn<PageActions['hasMapMoved']>(() => false),
    highlightFanFamilies: vi.fn<PageActions['highlightFanFamilies']>(),
    isFanFamilyChosen: vi.fn<PageActions['isFanFamilyChosen']>(() => false),
    leavePanel: vi.fn<PageActions['leavePanel']>(),
    moveView: vi.fn<PageActions['moveView']>(),
    openAlerts: vi.fn<PageActions['openAlerts']>(),
    openBackups: vi.fn<PageActions['openBackups']>(),
    openDates: vi.fn<PageActions['openDates']>(),
    openExport: vi.fn<PageActions['openExport']>(),
    openGlossary: vi.fn<PageActions['openGlossary']>(),
    openHistory: vi.fn<PageActions['openHistory']>(),
    openJourney: vi.fn<PageActions['openJourney']>(),
    openKinship: vi.fn<PageActions['openKinship']>(),
    openOrigins: vi.fn<PageActions['openOrigins']>(),
    openPerson: vi.fn<PageActions['openPerson']>(),
    openStories: vi.fn<PageActions['openStories']>(),
    openTimeline: vi.fn<PageActions['openTimeline']>(),
    openTree3D: vi.fn<PageActions['openTree3D']>(),
    openWeekSummary: vi.fn<PageActions['openWeekSummary']>(),
    redrawWithMotion: vi.fn<PageActions['redrawWithMotion']>((change) => change()),
    render: vi.fn<PageActions['render']>(),
    renderPanel: vi.fn<PageActions['renderPanel']>(),
    seeNews: vi.fn<PageActions['seeNews']>(),
    setRootPerson: vi.fn<PageActions['setRootPerson']>(),
    showMenu: vi.fn<PageActions['showMenu']>(),
    showOpening: vi.fn<PageActions['showOpening']>((onClose) => onClose()),
    showPaths: vi.fn<PageActions['showPaths']>(),
    updateHighlight: vi.fn<PageActions['updateHighlight']>(),
    viewScale: vi.fn<PageActions['viewScale']>(() => 1),
    zoomAt: vi.fn<PageActions['zoomAt']>(),
  };
}

type SampleLook = ControlsPageLook & VisitedHost;

export type StubbedActions = { [name in `${StubbedName}`]: Mock<PageActions[name]> };

type VisitedHost = { hostname?: string; linkedPersonId?: string | null };
