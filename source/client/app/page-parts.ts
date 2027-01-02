import type { LazyPart, StartPart } from '#source/client/app/lazy-parts';
import type { PreparationStep } from '#source/client/app/preparation-step';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { WindowName } from '#source/client/app/open-windows';
import { hasPersonInAddress, viewInAddress } from '#source/client/app/page-address';
import { personSheet } from '#source/client/app/panel-parts';
import { filters, legend, menu, messages, todayDates } from '#source/client/app/surface-parts';
import { about, contextMenu, fileExport, searchDocuments } from '#source/client/app/tool-parts';
import { fireflies, map, tree3D, viewDrawings, viewParts } from '#source/client/app/view-parts';
import { isFamilyWindow, windowNamesIn } from '#source/client/app/window-address';
import { kinSteps } from '#source/client/people/kin-steps';

const notifications: LazyPart = {
  actions: ['seeNews', 'showNews', 'toggleNotifications'],
  load: async (): Promise<StartPart> => {
    const { startNotifications } =
      await import('#source/client/notifications/notifications-window');
    return startNotifications;
  },
  windowName: WindowName.NOTIFICATIONS,
};
const windowParts = [
  about,
  {
    actions: [],
    load: async (): Promise<StartPart> => {
      const { startSearch } = await import('#source/client/search/search-window');
      return startSearch;
    },
    windowName: WindowName.SEARCH,
  },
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
    prepare: (): Promise<ReadonlyArray<PreparationStep>> => Promise.resolve(kinSteps()),
    windowName: WindowName.PEOPLE,
  },
  {
    actions: ['openKinship', 'openKinshipPair'],
    load: async (): Promise<StartPart> => {
      const { startKinship } = await import('#source/client/kinship-window/kinship-window');
      return startKinship;
    },
    needsTexts: true,
    windowName: WindowName.KINSHIP,
  },
  {
    actions: ['openDocument'],
    load: async (): Promise<StartPart> => {
      const { startDocuments } = await import('#source/client/scenes/documents/document-window');
      return startDocuments;
    },
    needsTexts: true,
    windowName: WindowName.DOCUMENT,
  },
  {
    actions: ['openCompare'],
    load: async (): Promise<StartPart> => {
      const { startCompare } = await import('#source/client/scenes/compare/compare-window');
      return startCompare;
    },
    needsTexts: true,
    windowName: WindowName.COMPARE,
  },
  {
    actions: ['openDossier'],
    load: async (): Promise<StartPart> => {
      const { startDossier } = await import('#source/client/scenes/dossier/dossier-window');
      return startDossier;
    },
    needsTexts: true,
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
      const { startCorrection } = await import('#source/client/corrections/correction-window');
      return startCorrection;
    },
    needsTexts: true,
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
    needsTexts: true,
    prepare: async (): Promise<ReadonlyArray<PreparationStep>> => {
      const { discoverySteps } = await import('#source/client/discoveries/discovery-sections');
      return discoverySteps();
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
    needsTexts: true,
    prepare: async (): Promise<ReadonlyArray<PreparationStep>> => {
      const { glossarySteps } = await import('#source/client/glossary/glossary-uses');
      return glossarySteps();
    },
    windowName: WindowName.GLOSSARY,
  },
  {
    actions: ['openQuestions'],
    load: async (): Promise<StartPart> => {
      const { startQuestions } = await import('#source/client/questions/questions-window');
      return startQuestions;
    },
    prepare: async (): Promise<ReadonlyArray<PreparationStep>> => {
      const { questionSteps } = await import('#source/client/questions/questions');
      return questionSteps();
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
    needsTexts: true,
    windowName: WindowName.BOOK,
  },
  {
    actions: ['openSuggestions'],
    load: async (): Promise<StartPart> => {
      const { startSuggestions } = await import('#source/client/suggestions/suggestions-window');
      return startSuggestions;
    },
    needsTexts: true,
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
    needsTexts: true,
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
  messages,
  filters,
  legend,
  viewDrawings,
  personSheet,
  menu,
  notifications,
  searchDocuments,
  contextMenu,
  map,
  fileExport,
  todayDates,
  fireflies,
  tree3D,
  ...windowParts,
] as const;

export function firstScreenParts(search: string): ReadonlyArray<LazyPart> {
  const names = new Set<WindowName>(windowNamesIn(new URLSearchParams(search)));
  if (storedText(StorageKey.OPENING) == null) {
    names.add(WindowName.OPENING);
  }
  const windows = windowParts.filter(({ windowName }) => names.has(windowName));
  const view = viewParts.get(viewInAddress(search));
  return [hasPersonInAddress(search) ? [personSheet] : [], view ?? [], windows].flat();
}

export function guestParts(): ReadonlyArray<LazyPart> {
  return pageParts.filter(({ windowName }) => windowName == null || !isFamilyWindow(windowName));
}
