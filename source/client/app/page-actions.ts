import type { ViewId } from '#source/client/app/view-state';
import type { Place } from '#source/client/context-menu/menu-position';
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
  chosenSenderName: (form: string) => string;
  clearFanFamily: () => void;
  closeSelects: () => void;
  confirmDiscard: (form: string, onDiscard: () => void) => boolean;
  copyPersonLink: (id: string) => void;
  enhanceSelect: (select: HTMLSelectElement, isSearchable: boolean) => void;
  enterView: () => void;
  focusRoot: () => void;
  focusSenderName: (form: string) => void;
  frameView: () => void;
  hasMapMoved: () => boolean;
  highlightFanFamilies: () => void;
  isFanFamilyChosen: () => boolean;
  markGlossary: (elements: ReadonlyArray<HTMLElement>) => void;
  moveView: (deltaX: number, deltaY: number, shouldAnimate: boolean) => void;
  offerRecollection: () => void;
  openAccess: () => void;
  openAlerts: () => void;
  openAppearance: () => void;
  openArchive: () => void;
  openBackups: () => void;
  openBook: () => void;
  openCalendar: () => void;
  openCompare: (value?: string) => void;
  openContextMenu: (id: string, point: Place) => void;
  openCorrection: (value: string, suggestion?: FamilySuggestion | null) => void;
  openDates: () => void;
  openDocument: (id: string, opening?: DocumentOpening) => void;
  openDossier: (personId?: string) => void;
  openEdit: (personId: string, suggestion?: FamilySuggestion | null) => void;
  openExport: (screen?: string) => void;
  openFailures: () => void;
  openGlossary: (wordId?: string) => void;
  openHistory: () => void;
  openJourney: () => void;
  openKinship: (id: string | null) => void;
  openPeople: (value?: string) => void;
  openPerson: (id: string) => void;
  openPhoto: (personId: string) => void;
  openProposal: () => void;
  openQuestions: (id?: string) => void;
  openRecollection: () => void;
  openStartPicker: () => void;
  openStories: (value?: string) => void;
  openSuggestion: (personId: string | null) => void;
  openSuggestions: (id?: string) => void;
  openTimeline: () => void;
  openTour: () => void;
  openTree3D: (id: string) => void;
  openUnlink: (personId: string) => void;
  openWeekSummary: () => void;
  redrawWithMotion: (change: () => void) => void;
  rememberSender: (form: string, author: string) => void;
  render: (shouldRefit: boolean) => void;
  renderMap: () => void;
  renderPanel: () => void;
  renderTree3D: () => void;
  returnToPeople: () => void;
  selectPerson: (id: string) => void;
  setRootPerson: (id: string) => void;
  setUpSender: (form: string) => void;
  showDisagreements: (personId: string) => void;
  showFoundDocuments: (searchText: string, peopleCount: number) => void;
  showHint: () => void;
  showInTree3D: (id: string) => void;
  showNews: () => void;
  showNotice: (text: string, undo?: NoticeUndo, undoLabel?: string) => void;
  showOpening: (onClose: () => void) => void;
  showRoute: (id: string) => void;
  showToast: (text: string) => void;
  switchView: (view: ViewId, isFlightSkipped?: boolean) => void;
  syncControls: () => void;
  syncScrollLock: () => void;
  syncSelects: () => void;
  updateFiltersBadge: () => void;
  updateHighlight: () => void;
  viewAs: (id: string) => void;
  viewScale: () => number;
  zoomAt: (factor: number, x: number, y: number, shouldAnimate?: boolean) => void;
};
