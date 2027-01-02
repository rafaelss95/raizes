import { screen } from '@testing-library/react';
import { vi } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { startAbout } from '#source/client/about/about-window';
import { setAccessRole } from '#source/client/access/access-role';
import { showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { startArchive } from '#source/client/archive/archive-window';
import { startBackups } from '#source/client/backups/backups-window';
import { startCalendar } from '#source/client/calendar/calendar-window';
import { startCorrection } from '#source/client/corrections/correction-window';
import { startExport } from '#source/client/export/export-window';
import { startDates } from '#source/client/family-dates/dates-window';
import { setFamily } from '#source/client/family/family-store';
import { startHypothesisForm } from '#source/client/forms/hypothesis-form';
import { startSuggestionForm } from '#source/client/forms/suggestion-form';
import { startGlossary } from '#source/client/glossary/glossary-window';
import { godparentKey } from '#source/client/godparents/godparent-key';
import { startGodparent } from '#source/client/godparents/godparent-window';
import { startKinship } from '#source/client/kinship-window/kinship-window';
import { startLevelChanges } from '#source/client/levels/level-changes-window';
import { startOrigins } from '#source/client/origins/origins-window';
import { startPeople } from '#source/client/people/people-window';
import { setPhotos } from '#source/client/photos/person-photos';
import { startPhoto } from '#source/client/photos/photo-window';
import { startProgress } from '#source/client/progress/progress-window';
import { startProposal } from '#source/client/proposals/proposal-window';
import { startQuestions } from '#source/client/questions/questions-window';
import { startRecollections } from '#source/client/recollections/recollection-window';
import { startBook } from '#source/client/scenes/book/book-window';
import { startCompare } from '#source/client/scenes/compare/compare-window';
import { startDossier } from '#source/client/scenes/dossier/dossier-window';
import { startReports } from '#source/client/scenes/family-reports/report-window';
import { startSearchDocuments } from '#source/client/search/search-documents';
import { startSearch } from '#source/client/search/search-window';
import { startFailures } from '#source/client/site-failures/failures-window';
import { startStories } from '#source/client/stories/stories-window';
import { startSuggestions } from '#source/client/suggestions/suggestions-window';
import { startEdit } from '#source/client/tree-changes/edit-window';
import { startHistory } from '#source/client/tree-changes/history-window';
import { startUnlink } from '#source/client/tree-changes/unlink-window';
import { startAlerts } from '#source/client/tree-watch/alerts-window';
import { treeWatchFile } from '#source/client/tree-watch/tree-watch-file';
import { startWeekSummary } from '#source/client/week-summary/week-summary';
import { startStartPicker } from '#source/client/windows/start-picker';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { drawOnFakeCanvases } from '#tests/client/support/drawn-canvases';
import { FakeSizeObserver } from '#tests/client/support/fake-size-observer';
import { answered, settled } from '#tests/client/windows/screen-page';
import { roleAs } from '#tests/support/access-role';
import { glossaryFamily } from '#tests/support/glossary-family';
import { memoryStore } from '#tests/support/memory-store';
import { questionFamily } from '#tests/support/question-family';
import { sampleFamily } from '#tests/support/sample-family';
import { sampleHypotheses } from '#tests/support/sample-hypotheses';
import { familyWithPerson, sceneFamily } from '#tests/support/scene-family';
import { storyFamily } from '#tests/support/story-family';
import { ADMINISTRATOR_EMAIL } from '#tests/support/worker-calls';

const siteFiles = { 'tree-watch.json': treeWatchFile(sampleFamily) };
const familyWithHypotheses = { ...sampleFamily, hypotheses: sampleHypotheses };
const GODPARENT_NAME = 'Ruy de Souza';
export const reactWindows = [
  { family: sampleFamily, name: WindowName.ABOUT, start: startAbout, value: '' },
  servedWindow(WindowName.ALERTS, startAlerts),
  servedWindow(WindowName.BACKUPS, startBackups),
  servedWindow(WindowName.CALENDAR, startCalendar),
  { family: sceneFamily, name: WindowName.DATES, start: startDatesOfChild, value: '' },
  servedWindow(WindowName.FAILURES, startFailures),
  { family: sceneFamily, name: WindowName.BOOK, start: startDrawnBook, value: '' },
  { family: sceneFamily, name: WindowName.COMPARE, start: startCompare, value: '' },
  { family: sceneFamily, name: WindowName.DOSSIER, start: startDossier, value: 'father' },
  { family: glossaryFamily(), name: WindowName.GLOSSARY, start: startGlossary, value: 'dito' },
  { family: sceneFamily, name: WindowName.PEOPLE, start: startPeopleOfChild, value: 'lago' },
  { family: sceneFamily, name: WindowName.ARCHIVE, start: startArchive, value: '' },
  { family: sceneFamily, name: WindowName.EXPORT, start: startExport, value: '' },
  { family: sceneFamily, name: WindowName.SEARCH, start: startWholeSearch, value: '' },
  {
    family: familyWithPerson('aunt', { godparents: [{ name: GODPARENT_NAME }] }),
    name: WindowName.GODPARENT,
    start: startGodparent,
    value: godparentKey({ baptismId: 'aunt', name: GODPARENT_NAME }),
  },
  { family: sampleFamily, name: WindowName.HISTORY, start: startHistory, value: '' },
  servedWindow(WindowName.WEEK_SUMMARY, startWeekSummary),
  { family: storyFamily, name: WindowName.STORIES, start: startStories, value: 'lago' },
  { family: sceneFamily, name: WindowName.KINSHIP, start: startKinship, value: 'child,aunt' },
  { family: sampleFamily, name: WindowName.EDIT, start: startEdit, value: 'grandfather' },
  {
    family: sceneFamily,
    name: WindowName.CORRECTION,
    start: startCorrection,
    value: 'book,summary',
  },
  {
    family: familyWithHypotheses,
    name: WindowName.HYPOTHESIS,
    start: startHypothesisForm,
    value: 'outside',
  },
  {
    family: sampleFamily,
    name: WindowName.SUGGESTION,
    start: startFamilySuggestion,
    value: 'aunt',
  },
  servedWindow(WindowName.PROPOSAL, startProposal),
  servedWindow(WindowName.QUESTIONS, startQuestions),
  { family: sampleFamily, name: WindowName.RECOLLECTION, start: startRecollections, value: '' },
  { family: sampleFamily, name: WindowName.SUGGESTIONS, start: startSuggestions, value: '' },
  { family: sampleFamily, name: WindowName.UNLINK, start: startUnlink, value: 'grandfather' },
  {
    family: sceneFamily,
    name: WindowName.REPORT,
    start: startReports,
    value: 'descendants,grandfather',
  },
  {
    family: questionFamily(),
    name: WindowName.LEVEL_CHANGES,
    start: (): void => {
      registerPageActions({ seeNews: vi.fn<(name: string) => void>() });
      startLevelChanges();
    },
    value: '',
  },
  { family: questionFamily(), name: WindowName.ORIGINS, start: startOrigins, value: '' },
  {
    family: sceneFamily,
    name: WindowName.PHOTO,
    start: (): void => {
      setPhotos([{ personId: 'aunt', version: 'first' }]);
      startPhoto();
    },
    value: 'aunt',
  },
  { family: sceneFamily, name: WindowName.VIEW_AS, start: startStartPicker, value: '' },
  { family: questionFamily(), name: WindowName.PROGRESS, start: startProgress, value: '' },
] as const satisfies ReadonlyArray<ReactWindow>;

export async function openReactWindow(shown: ReactWindow): Promise<HTMLElement> {
  setFamily(shown.family);
  await settled(shown.start);
  await answered(() => showWindow(shown.name, shown.value));
  return screen.getByRole('dialog');
}

function servedWindow(name: WindowName, start: () => void): ReactWindow {
  return {
    family: sampleFamily,
    name,
    start: (): void => {
      serveWorker(ADMINISTRATOR_EMAIL, memoryStore(), siteFiles);
      start();
    },
    value: '',
  };
}

function startDrawnBook(): void {
  viewState.rootId = 'child';
  drawOnFakeCanvases();
  vi.stubGlobal('ResizeObserver', FakeSizeObserver);
  startBook();
}

function startDatesOfChild(): void {
  viewState.rootId = 'child';
  startDates();
}

function startFamilySuggestion(): void {
  setAccessRole(roleAs(AccessProfile.FAMILY));
  startSuggestionForm();
}

function startPeopleOfChild(): void {
  viewState.rootId = 'child';
  startPeople();
}

function startWholeSearch(): void {
  startSearchDocuments();
  startSearch();
}

export type ReactWindow = { family: Family; name: WindowName; start: () => void; value: string };
