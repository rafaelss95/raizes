import type { ViewId } from '#source/client/app/view-state';
import type { Place } from '#source/client/context-menu/menu-place';
import type { FamilySuggestion } from '#source/client/suggestions/suggestions-client';
import { MissingActionError } from '#source/errors/missing-action-error';

const registered: Partial<PageActions> = {};

export function pageAction<T extends keyof PageActions>(name: T): PageActions[T] {
  const action = registered[name];
  if (action == null) {
    throw new MissingActionError(name);
  }
  return action;
}

export function registerPageActions(actions: Partial<PageActions>): void {
  Object.assign(registered, actions);
}

export type DocumentOpening = { personId?: string; searchText?: string };

export type NoticeUndo = () => void;

export type PageActions = {
  cancelDrag: () => void;
  centerAboveSheet: (id: string) => void;
  changePhoto: (personId: string, file: File) => void;
  clearFanFamily: () => void;
  clearSheet: () => void;
  closeContextMenu: () => void;
  drawSheet: (personId: string) => void;
  enterView: () => void;
  focusRoot: () => void;
  focusSheet: () => void;
  frameView: () => void;
  hasMapMoved: () => boolean;
  highlightFanFamilies: () => void;
  isFanFamilyChosen: () => boolean;
  leavePanel: () => void;
  moveView: (deltaX: number, deltaY: number, shouldAnimate: boolean) => void;
  offerRecollection: () => void;
  openAbout: (value?: string) => void;
  openAbsence: (personId: string) => void;
  openAccess: (shown?: string) => void;
  openAlerts: () => void;
  openAppearance: () => void;
  openArchive: (value?: string) => void;
  openBackups: () => void;
  openBook: (value?: string) => void;
  openCalendar: () => void;
  openCompare: (value?: string) => void;
  openContextMenu: (id: string, point: Place) => void;
  openCorrection: (value: string, suggestion?: FamilySuggestion | null) => void;
  openDates: () => void;
  openDocument: (id: string, opening?: DocumentOpening) => void;
  openDossier: (personId?: string) => void;
  openDots: () => void;
  openEdit: (personId: string, suggestion?: FamilySuggestion | null) => void;
  openExport: (screen?: string) => void;
  openFailures: () => void;
  openGlossary: (wordId?: string) => void;
  openGodparent: (name: string, childId: string) => void;
  openHistory: () => void;
  openHypothesisReview: (id: string, questionId?: string | null) => void;
  openJourney: () => void;
  openKinship: (id: string | null) => void;
  openKinshipPair: (pair: string) => void;
  openLevelChanges: () => void;
  openLineage: () => void;
  openLives: () => void;
  openOrigins: (key?: string) => void;
  openPeople: (value?: string) => void;
  openPerson: (id: string) => void;
  openPersonMenu: (id: string, point: Place) => void;
  openPhoto: (personId: string) => void;
  openProgress: (distance?: string) => void;
  openProposal: () => void;
  openQuestions: (id?: string) => void;
  openRecollection: () => void;
  openRelative: (personId: string) => void;
  openReport: (value?: string) => void;
  openStartPicker: () => void;
  openStories: (value?: string) => void;
  openSuggestion: (personId: string | null) => void;
  openSuggestions: (id?: string) => void;
  openTimeline: () => void;
  openTour: () => void;
  openTree3D: (id: string) => void;
  openUnlink: (personId: string) => void;
  openWeekSummary: () => void;
  redrawView: () => void;
  redrawWithMotion: (change: () => void) => void;
  render: (shouldRefit: boolean) => void;
  renderMap: () => void;
  renderPanel: () => void;
  renderTree3D: () => void;
  returnToPeople: () => void;
  seeNews: (name: string) => void;
  selectPerson: (id: string) => void;
  setRootPerson: (id: string) => void;
  showFileExport: () => void;
  showFilters: () => void;
  showFoundDocuments: (searchText: string) => void;
  showHint: () => void;
  showInTree3D: (id: string) => void;
  showMenu: () => void;
  showNews: () => void;
  showNotice: (text: string, undo?: NoticeUndo, undoLabel?: string) => void;
  showOpening: (onClose: () => void) => void;
  showPaths: (onClose: () => void) => void;
  showRoute: (id: string) => void;
  showToast: (text: string) => void;
  switchView: (view: ViewId, isFlightSkipped?: boolean) => void;
  toggleNotifications: () => void;
  updateFiltersBadge: () => void;
  updateHighlight: () => void;
  viewAs: (id: string) => void;
  viewScale: () => number;
  zoomAt: (factor: number, x: number, y: number, shouldAnimate?: boolean) => void;
};
