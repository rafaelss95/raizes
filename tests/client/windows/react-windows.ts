import type { Family } from '#source/client/family/family-types';
import { WindowName } from '#source/client/app/open-windows';
import { viewState } from '#source/client/app/view-state';
import { startBackups } from '#source/client/backups/backups-window';
import { startCalendar } from '#source/client/calendar/calendar-window';
import { startDates } from '#source/client/family-dates/dates-window';
import { startGlossary } from '#source/client/glossary/glossary-window';
import { godparentKey } from '#source/client/godparents/godparent-key';
import { startGodparent } from '#source/client/godparents/godparent-window';
import { startPeople } from '#source/client/people/people-window';
import { startRecollections } from '#source/client/recollections/recollection-window';
import { startFailures } from '#source/client/site-failures/failures-window';
import { startStories } from '#source/client/stories/stories-window';
import { startSuggestions } from '#source/client/suggestions/suggestions-window';
import { startHistory } from '#source/client/tree-changes/history-window';
import { startUnlink } from '#source/client/tree-changes/unlink-window';
import { startAlerts } from '#source/client/tree-watch/alerts-window';
import { treeWatchFile } from '#source/client/tree-watch/tree-watch-file';
import { startWeekSummary } from '#source/client/week-summary/week-summary';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { glossaryFamily } from '#tests/support/glossary-family';
import { memoryStore } from '#tests/support/memory-store';
import { sampleFamily } from '#tests/support/sample-family';
import { familyWithPerson, sceneFamily } from '#tests/support/scene-family';
import { storyFamily } from '#tests/support/story-family';
import { ADMINISTRATOR_EMAIL } from '#tests/support/worker-calls';

const siteFiles = { 'tree-watch.json': treeWatchFile(sampleFamily) };
const GODPARENT_NAME = 'Ruy de Souza';
export const reactWindows = [
  servedWindow(WindowName.ALERTS, startAlerts),
  servedWindow(WindowName.BACKUPS, startBackups),
  servedWindow(WindowName.CALENDAR, startCalendar),
  { family: sceneFamily, name: WindowName.DATES, start: startDatesOfChild, value: '' },
  servedWindow(WindowName.FAILURES, startFailures),
  { family: glossaryFamily(), name: WindowName.GLOSSARY, start: startGlossary, value: 'dito' },
  { family: sceneFamily, name: WindowName.PEOPLE, start: startPeopleOfChild, value: 'lago' },
  {
    family: familyWithPerson('aunt', { godparents: [{ name: GODPARENT_NAME }] }),
    name: WindowName.GODPARENT,
    start: startGodparent,
    value: godparentKey({ baptismId: 'aunt', name: GODPARENT_NAME }),
  },
  { family: sampleFamily, name: WindowName.HISTORY, start: startHistory, value: '' },
  servedWindow(WindowName.WEEK_SUMMARY, startWeekSummary),
  { family: storyFamily, name: WindowName.STORIES, start: startStories, value: 'lago' },
  { family: sampleFamily, name: WindowName.RECOLLECTION, start: startRecollections, value: '' },
  { family: sampleFamily, name: WindowName.SUGGESTIONS, start: startSuggestions, value: '' },
  { family: sampleFamily, name: WindowName.UNLINK, start: startUnlink, value: 'grandfather' },
] as const satisfies ReadonlyArray<ReactWindow>;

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

function startDatesOfChild(): void {
  viewState.rootId = 'child';
  startDates();
}

function startPeopleOfChild(): void {
  viewState.rootId = 'child';
  startPeople();
}

export type ReactWindow = { family: Family; name: WindowName; start: () => void; value: string };
