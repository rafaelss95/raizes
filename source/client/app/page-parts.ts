import type { LazyPart, StartPart } from '#source/client/app/lazy-parts';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { WindowName } from '#source/client/app/open-windows';
import { viewInAddress } from '#source/client/app/page-address';
import { doubts, levelMoves, levelNote } from '#source/client/app/panel-parts';
import { map, tree3D, viewParts } from '#source/client/app/view-parts';
import { isFamilyWindow, windowNamesIn } from '#source/client/app/window-address';

const contextMenu: LazyPart = {
  actions: ['closeContextMenu', 'openContextMenu', 'openPersonMenu', 'viewAs'],
  load: async (): Promise<StartPart> => {
    const { startContextMenu } = await import('#source/client/context-menu/start-context-menu');
    return startContextMenu;
  },
  windowName: null,
};
const glossaryWords: LazyPart = {
  actions: ['markGlossary'],
  load: async (): Promise<StartPart> => {
    const { startWordNotes } = await import('#source/client/glossary/word-notes');
    return startWordNotes;
  },
  windowName: null,
};
const notifications: LazyPart = {
  actions: ['seeNews', 'showNews', 'toggleNotifications'],
  load: async (): Promise<StartPart> => {
    const { startNotifications } =
      await import('#source/client/notifications/notifications-window');
    return startNotifications;
  },
  windowName: WindowName.NOTIFICATIONS,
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
const traitFields: LazyPart = {
  actions: ['drawTraitFields', 'syncTraitFields'],
  load: async (): Promise<StartPart> => {
    const { startTraitFields } = await import('#source/client/controls/trait-fields');
    return startTraitFields;
  },
  windowName: null,
};
const windowParts = [
  {
    actions: ['openAppearance'],
    load: async (): Promise<StartPart> => {
      const { startAppearance } = await import('#source/client/controls/appearance-window');
      return startAppearance;
    },
    windowName: WindowName.APPEARANCE,
  },
  {
    actions: ['openTour'],
    load: async (): Promise<StartPart> => {
      const { startTour } = await import('#source/client/tour/tour');
      return startTour;
    },
    windowName: WindowName.TOUR,
  },
  {
    actions: ['openPeople', 'returnToPeople'],
    load: async (): Promise<StartPart> => {
      const { startPeople } = await import('#source/client/people/people-window');
      return startPeople;
    },
    windowName: WindowName.PEOPLE,
  },
  {
    actions: ['openKinship', 'openKinshipPair'],
    load: async (): Promise<StartPart> => {
      const { startKinship } = await import('#source/client/kinship-window/kinship-window');
      return startKinship;
    },
    windowName: WindowName.KINSHIP,
  },
  {
    actions: ['openDocument'],
    load: async (): Promise<StartPart> => {
      const { startDocuments } = await import('#source/client/scenes/documents/document-window');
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
    actions: ['openReport'],
    load: async (): Promise<StartPart> => {
      const { startReports } = await import('#source/client/scenes/family-reports/report-window');
      return startReports;
    },
    windowName: WindowName.REPORT,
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
      const { startDates } = await import('#source/client/family-dates/dates-window');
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
      const { startStories } = await import('#source/client/stories/stories-window');
      return startStories;
    },
    windowName: WindowName.STORIES,
  },
  {
    actions: ['openGodparent'],
    load: async (): Promise<StartPart> => {
      const { startGodparent } = await import('#source/client/godparents/godparent-window');
      return startGodparent;
    },
    windowName: WindowName.GODPARENT,
  },
  {
    actions: ['openLevelChanges'],
    load: async (): Promise<StartPart> => {
      const { startLevelChanges } = await import('#source/client/levels/level-changes-window');
      return startLevelChanges;
    },
    windowName: WindowName.LEVEL_CHANGES,
  },
  {
    actions: ['openOrigins'],
    load: async (): Promise<StartPart> => {
      const { startOrigins } = await import('#source/client/origins/origins-window');
      return startOrigins;
    },
    windowName: WindowName.ORIGINS,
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
    actions: ['openGlossary'],
    load: async (): Promise<StartPart> => {
      const { startGlossary } = await import('#source/client/glossary/glossary-window');
      return startGlossary;
    },
    windowName: WindowName.GLOSSARY,
  },
  {
    actions: ['openQuestions'],
    load: async (): Promise<StartPart> => {
      const { startQuestions } = await import('#source/client/questions/questions-window');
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
    actions: ['openJourney'],
    load: async (): Promise<StartPart> => {
      const { startJourney } = await import('#source/client/scenes/journey/journey-window');
      return startJourney;
    },
    windowName: WindowName.JOURNEY,
  },
  {
    actions: ['showOpening', 'showPaths'],
    load: async (): Promise<StartPart> => {
      const { startOpening } = await import('#source/client/scenes/opening/opening-film');
      return startOpening;
    },
    windowName: WindowName.OPENING,
  },
  {
    actions: ['openBook'],
    load: async (): Promise<StartPart> => {
      const { startBook } = await import('#source/client/scenes/book/book-window');
      return startBook;
    },
    windowName: WindowName.BOOK,
  },
  {
    actions: ['openSuggestions'],
    load: async (): Promise<StartPart> => {
      const { startSuggestions } = await import('#source/client/suggestions/suggestions-window');
      return startSuggestions;
    },
    windowName: WindowName.SUGGESTIONS,
  },
  {
    actions: ['openEdit', 'openRelative'],
    load: async (): Promise<StartPart> => {
      const { startEdit } = await import('#source/client/tree-changes/edit-window');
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
      const { startHistory } = await import('#source/client/tree-changes/history-window');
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
    actions: ['changePhoto', 'openPhoto'],
    load: async (): Promise<StartPart> => {
      const { startPhoto } = await import('#source/client/photos/photo-window');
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
      const { startAccess } = await import('#source/client/access/access-window');
      return startAccess;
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
    actions: ['openStartPicker'],
    load: async (): Promise<StartPart> => {
      const { startStartPicker } = await import('#source/client/windows/start-picker');
      return startStartPicker;
    },
    windowName: WindowName.VIEW_AS,
  },
  {
    actions: ['openSuggestion'],
    load: async (): Promise<StartPart> => {
      const { startSuggestionForm } = await import('#source/client/forms/suggestion-form');
      return startSuggestionForm;
    },
    windowName: WindowName.SUGGESTION,
  },
  {
    actions: ['openHypothesisReview'],
    load: async (): Promise<StartPart> => {
      const { startHypothesisForm } = await import('#source/client/forms/hypothesis-form');
      return startHypothesisForm;
    },
    windowName: WindowName.HYPOTHESIS,
  },
  {
    actions: ['openFailures'],
    load: async (): Promise<StartPart> => {
      const { startFailures } = await import('#source/client/site-failures/failures-window');
      return startFailures;
    },
    windowName: WindowName.FAILURES,
  },
] as const satisfies ReadonlyArray<LazyPart>;
export const pageParts = [
  notifications,
  doubts,
  levelMoves,
  glossaryWords,
  levelNote,
  searchDocuments,
  contextMenu,
  map,
  todayDates,
  traitFields,
  tree3D,
  ...windowParts,
] as const;

export function firstScreenParts(search: string): ReadonlyArray<LazyPart> {
  const names = new Set<WindowName>(windowNamesIn(new URLSearchParams(search)));
  if (storedText(StorageKey.OPENING) == null) {
    names.add(WindowName.OPENING).add(WindowName.EXPORT);
  }
  const windows = windowParts.filter(({ windowName }) => names.has(windowName));
  const view = viewParts.get(viewInAddress(search));
  return view == null ? windows : [view, ...windows];
}

export function guestParts(): ReadonlyArray<LazyPart> {
  return pageParts.filter(({ windowName }) => windowName == null || !isFamilyWindow(windowName));
}
