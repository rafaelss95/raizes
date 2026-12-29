import type { ViewId } from '#source/client/app/view-state';
import { MissingActionError } from '#source/errors/missing-action-error';

const registered: Partial<PageActions> = {};

export function pageAction<Name extends keyof PageActions>(name: Name): PageActions[Name] {
  const action = registered[name];
  if (action == null) {
    throw new MissingActionError(name);
  }
  return action;
}

export function registerPageActions(actions: Partial<PageActions>): void {
  Object.assign(registered, actions);
}

export type NoticeUndo = () => void;

export type PageActions = {
  closeSelects: () => void;
  confirmDiscard: (form: string, onDiscard: () => void) => boolean;
  enhanceSelect: (select: HTMLSelectElement, isSearchable: boolean) => void;
  openBirthdays: () => void;
  openDocument: (id: string) => void;
  openDocumentList: () => void;
  openJourney: () => void;
  openKinship: (id: string | null) => void;
  openPerson: (id: string) => void;
  openShare: () => void;
  openSuggestion: (personId: string | null) => void;
  openTimeline: () => void;
  openTree3D: (id: string) => void;
  render: (shouldRefit: boolean) => void;
  renderPanel: () => void;
  selectPerson: (id: string) => void;
  setRootPerson: (id: string) => void;
  showNotice: (text: string, undo?: NoticeUndo) => void;
  showOpening: (onClose: () => void) => void;
  showToast: (text: string) => void;
  switchView: (view: ViewId) => void;
  syncControls: () => void;
  syncScrollLock: () => void;
  syncSelects: () => void;
  updateFiltersBadge: () => void;
  viewAs: (id: string) => void;
};
