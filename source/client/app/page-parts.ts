import type { LazyPart, StartPart } from '#source/client/app/lazy-parts';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { WindowName } from '#source/client/app/open-windows';
import { isMapAddress } from '#source/client/app/page-address';
import { isFamilyWindow, windowNamesIn } from '#source/client/app/window-address';

const contextMenu: LazyPart = {
  actions: ['copyPersonLink', 'openContextMenu', 'viewAs'],
  load: async (): Promise<StartPart> => {
    const { startContextMenu } = await import('#source/client/context-menu/context-menu');
    return startContextMenu;
  },
  windowName: null,
};
const disagreements: LazyPart = {
  actions: ['showDisagreements'],
  load: async (): Promise<StartPart> => {
    const { startDisagreementLines } = await import('#source/client/panel/disagreement-lines');
    return startDisagreementLines;
  },
  windowName: null,
};
const map: LazyPart = {
  actions: ['renderMap', 'showRoute'],
  load: async (): Promise<StartPart> => {
    const { startMap } = await import('#source/client/scenes/map/map-view');
    return startMap;
  },
  windowName: null,
};
const searchDocuments: LazyPart = {
  actions: ['showFoundDocuments'],
  load: async (): Promise<StartPart> => {
    const { startSearchDocuments } = await import('#source/client/search/search-documents');
    return startSearchDocuments;
  },
  windowName: null,
};
const todayDates: LazyPart = {
  actions: [],
  load: async (): Promise<StartPart> => {
    const { startTodayDates } = await import('#source/client/notifications/today-dates');
    return startTodayDates;
  },
  windowName: null,
};
const windowParts = [
  {
    actions: ['openTour'],
    load: async (): Promise<StartPart> => {
      const { startTour } = await import('#source/client/tour/tour');
      return startTour;
    },
    windowName: WindowName.TOUR,
  },
  {
    actions: ['openPeople'],
    load: async (): Promise<StartPart> => {
      const { startPeople } = await import('#source/client/people/people-dialog');
      return startPeople;
    },
    windowName: WindowName.PEOPLE,
  },
  {
    actions: ['openKinship'],
    load: async (): Promise<StartPart> => {
      const { startKinshipDialog } = await import('#source/client/kinship-dialog/kinship-dialog');
      return startKinshipDialog;
    },
    windowName: WindowName.KINSHIP,
  },
  {
    actions: ['openDocument'],
    load: async (): Promise<StartPart> => {
      const { startDocuments } = await import('#source/client/scenes/documents/document-dialog');
      return startDocuments;
    },
    windowName: WindowName.DOCUMENT,
  },
  {
    actions: ['openCompare'],
    load: async (): Promise<StartPart> => {
      const { startCompare } = await import('#source/client/scenes/compare/compare-window');
      return startCompare;
    },
    windowName: WindowName.COMPARE,
  },
  {
    actions: ['openDossier'],
    load: async (): Promise<StartPart> => {
      const { startDossier } = await import('#source/client/scenes/dossier/dossier-window');
      return startDossier;
    },
    windowName: WindowName.DOSSIER,
  },
  {
    actions: ['openCorrection'],
    load: async (): Promise<StartPart> => {
      const { startCorrection } = await import('#source/client/corrections/correction');
      return startCorrection;
    },
    windowName: WindowName.CORRECTION,
  },
  {
    actions: ['openDates'],
    load: async (): Promise<StartPart> => {
      const { startDates } = await import('#source/client/family-dates/dates-dialog');
      return startDates;
    },
    windowName: WindowName.DATES,
  },
  {
    actions: ['openCalendar'],
    load: async (): Promise<StartPart> => {
      const { startCalendar } = await import('#source/client/calendar/calendar-window');
      return startCalendar;
    },
    windowName: WindowName.CALENDAR,
  },
  {
    actions: ['openStories'],
    load: async (): Promise<StartPart> => {
      const { startStories } = await import('#source/client/stories/stories-dialog');
      return startStories;
    },
    windowName: WindowName.STORIES,
  },
  {
    actions: ['openDiscoveries'],
    load: async (): Promise<StartPart> => {
      const { startDiscoveries } = await import('#source/client/discoveries/discoveries-dialog');
      return startDiscoveries;
    },
    windowName: WindowName.DISCOVERIES,
  },
  {
    actions: ['openEvidence'],
    load: async (): Promise<StartPart> => {
      const { startEvidence } = await import('#source/client/evidence/evidence-window');
      return startEvidence;
    },
    windowName: WindowName.EVIDENCE,
  },
  {
    actions: ['openProgress'],
    load: async (): Promise<StartPart> => {
      const { startProgress } = await import('#source/client/progress/progress-window');
      return startProgress;
    },
    windowName: WindowName.PROGRESS,
  },
  {
    actions: ['openQuestions'],
    load: async (): Promise<StartPart> => {
      const { startQuestions } = await import('#source/client/questions/questions-dialog');
      return startQuestions;
    },
    windowName: WindowName.QUESTIONS,
  },
  {
    actions: ['offerRecollection', 'openRecollection'],
    load: async (): Promise<StartPart> => {
      const { startRecollections } =
        await import('#source/client/recollections/recollection-window');
      return startRecollections;
    },
    windowName: WindowName.RECOLLECTION,
  },
  {
    actions: ['openTimeline'],
    load: async (): Promise<StartPart> => {
      const { startTimeline } = await import('#source/client/scenes/timeline/timeline');
      return startTimeline;
    },
    windowName: WindowName.TIMELINE,
  },
  {
    actions: ['openTree3D'],
    load: async (): Promise<StartPart> => {
      const { startTree3D } = await import('#source/client/scenes/tree-3d/tree-3d');
      return startTree3D;
    },
    windowName: WindowName.TREE_3D,
  },
  {
    actions: ['openJourney'],
    load: async (): Promise<StartPart> => {
      const { startJourney } = await import('#source/client/scenes/journey/journey-dialog');
      return startJourney;
    },
    windowName: WindowName.JOURNEY,
  },
  {
    actions: ['showOpening'],
    load: async (): Promise<StartPart> => {
      const { startOpening } = await import('#source/client/scenes/opening/opening-film');
      return startOpening;
    },
    windowName: WindowName.OPENING,
  },
  {
    actions: ['openBook'],
    load: async (): Promise<StartPart> => {
      const { startBook } = await import('#source/client/scenes/book/book-dialog');
      return startBook;
    },
    windowName: WindowName.BOOK,
  },
  {
    actions: ['openSuggestions'],
    load: async (): Promise<StartPart> => {
      const { startSuggestions } = await import('#source/client/suggestions/suggestions-dialog');
      return startSuggestions;
    },
    windowName: WindowName.SUGGESTIONS,
  },
  {
    actions: ['openEdit'],
    load: async (): Promise<StartPart> => {
      const { startEdit } = await import('#source/client/tree-changes/edit-dialog');
      return startEdit;
    },
    windowName: WindowName.EDIT,
  },
  {
    actions: ['openUnlink'],
    load: async (): Promise<StartPart> => {
      const { startUnlink } = await import('#source/client/tree-changes/unlink-window');
      return startUnlink;
    },
    windowName: WindowName.UNLINK,
  },
  {
    actions: ['openHistory'],
    load: async (): Promise<StartPart> => {
      const { startHistory } = await import('#source/client/tree-changes/history-dialog');
      return startHistory;
    },
    windowName: WindowName.HISTORY,
  },
  {
    actions: ['openAlerts'],
    load: async (): Promise<StartPart> => {
      const { startAlerts } = await import('#source/client/tree-watch/alerts-window');
      return startAlerts;
    },
    windowName: WindowName.ALERTS,
  },
  {
    actions: ['openWeekSummary'],
    load: async (): Promise<StartPart> => {
      const { startWeekSummary } = await import('#source/client/week-summary/week-summary');
      return startWeekSummary;
    },
    windowName: WindowName.WEEK_SUMMARY,
  },
  {
    actions: ['openPhoto'],
    load: async (): Promise<StartPart> => {
      const { startPhoto } = await import('#source/client/photos/photo-dialog');
      return startPhoto;
    },
    windowName: WindowName.PHOTO,
  },
  {
    actions: ['openProposal'],
    load: async (): Promise<StartPart> => {
      const { startProposal } = await import('#source/client/proposals/proposal-window');
      return startProposal;
    },
    windowName: WindowName.PROPOSAL,
  },
  {
    actions: ['openArchive'],
    load: async (): Promise<StartPart> => {
      const { startArchive } = await import('#source/client/archive/archive-window');
      return startArchive;
    },
    windowName: WindowName.ARCHIVE,
  },
  {
    actions: ['openExport'],
    load: async (): Promise<StartPart> => {
      const { startExport } = await import('#source/client/export/export-window');
      return startExport;
    },
    windowName: WindowName.EXPORT,
  },
  {
    actions: ['openAccess'],
    load: async (): Promise<StartPart> => {
      const { startAccessDialog } = await import('#source/client/access/access-dialog');
      return startAccessDialog;
    },
    windowName: WindowName.ACCESS,
  },
  {
    actions: ['openBackups'],
    load: async (): Promise<StartPart> => {
      const { startBackups } = await import('#source/client/backups/backups-window');
      return startBackups;
    },
    windowName: WindowName.BACKUPS,
  },
  {
    actions: ['openFailures'],
    load: async (): Promise<StartPart> => {
      const { startFailures } = await import('#source/client/site-failures/failures-dialog');
      return startFailures;
    },
    windowName: WindowName.FAILURES,
  },
] as const satisfies ReadonlyArray<LazyPart>;
export const pageParts = [
  disagreements,
  searchDocuments,
  contextMenu,
  map,
  todayDates,
  ...windowParts,
] as const;

export function firstScreenParts(search: string): ReadonlyArray<LazyPart> {
  const names = new Set<WindowName>(windowNamesIn(new URLSearchParams(search)));
  if (storedText(StorageKey.OPENING) == null) {
    names.add(WindowName.OPENING).add(WindowName.EXPORT);
  }
  const windows = windowParts.filter(({ windowName }) => names.has(windowName));
  return isMapAddress(search) ? [map, ...windows] : windows;
}

export function guestParts(): ReadonlyArray<LazyPart> {
  return pageParts.filter(({ windowName }) => windowName == null || !isFamilyWindow(windowName));
}
