import type { Family } from '#source/client/family/family-types';
import { WindowName } from '#source/client/app/open-windows';
import { ADMINISTRATOR_EMAIL } from '#tests/support/worker-calls';
import { familyWithPerson, sceneFamily } from '#tests/support/scene-family';
import { glossaryFamily } from '#tests/support/glossary-family';
import { godparentKey } from '#source/client/godparents/godparent-key';
import { memoryStore } from '#tests/support/memory-store';
import { sampleFamily } from '#tests/support/sample-family';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { startAlerts } from '#source/client/tree-watch/alerts-window';
import { startArchive } from '#source/client/archive/archive-window';
import { startBackups } from '#source/client/backups/backups-window';
import { startFailures } from '#source/client/site-failures/failures-window';
import { startGlossary } from '#source/client/glossary/glossary-window';
import { startGodparent } from '#source/client/godparents/godparent-window';
import { startHistory } from '#source/client/tree-changes/history-window';
import { startPeople } from '#source/client/people/people-window';
import { startRecollections } from '#source/client/recollections/recollection-window';
import { startSearch } from '#source/client/search/search-window';
import { startSuggestions } from '#source/client/suggestions/suggestions-window';
import { startUnlink } from '#source/client/tree-changes/unlink-window';
import { treeWatchFile } from '#source/client/tree-watch/tree-watch-file';
import { viewState } from '#source/client/app/view-state';

const siteFiles = { 'tree-watch.json': treeWatchFile(sampleFamily) };
const GODPARENT_NAME = 'Ruy de Souza';
export const reactWindows = [
  servedWindow(WindowName.ALERTS, startAlerts),
  servedWindow(WindowName.BACKUPS, startBackups),
  servedWindow(WindowName.FAILURES, startFailures),
  { family: sceneFamily, name: WindowName.ARCHIVE, start: startArchive, value: '' },
  { family: glossaryFamily(), name: WindowName.GLOSSARY, start: startGlossary, value: 'dito' },
  { family: sceneFamily, name: WindowName.PEOPLE, start: startPeopleOfChild, value: 'lago' },
  { family: sceneFamily, name: WindowName.SEARCH, start: startSearch, value: '' },
  {
    family: familyWithPerson('aunt', { godparents: [{ name: GODPARENT_NAME }] }),
    name: WindowName.GODPARENT,
    start: startGodparent,
    value: godparentKey({ baptismId: 'aunt', name: GODPARENT_NAME }),
  },
  { family: sampleFamily, name: WindowName.HISTORY, start: startHistory, value: '' },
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

function startPeopleOfChild(): void {
  viewState.rootId = 'child';
  startPeople();
}

export type ReactWindow = { family: Family; name: WindowName; start: () => void; value: string };
