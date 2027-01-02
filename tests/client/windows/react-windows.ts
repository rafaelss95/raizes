import { vi } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { startBackups } from '#source/client/backups/backups-window';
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
import { startRecollections } from '#source/client/recollections/recollection-window';
import { startFailures } from '#source/client/site-failures/failures-window';
import { startSuggestions } from '#source/client/suggestions/suggestions-window';
import { startHistory } from '#source/client/tree-changes/history-window';
import { startUnlink } from '#source/client/tree-changes/unlink-window';
import { startAlerts } from '#source/client/tree-watch/alerts-window';
import { treeWatchFile } from '#source/client/tree-watch/tree-watch-file';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { glossaryFamily } from '#tests/support/glossary-family';
import { memoryStore } from '#tests/support/memory-store';
import { questionFamily } from '#tests/support/question-family';
import { sampleFamily } from '#tests/support/sample-family';
import { familyWithPerson, sceneFamily } from '#tests/support/scene-family';
import { ADMINISTRATOR_EMAIL } from '#tests/support/worker-calls';

const siteFiles = { 'tree-watch.json': treeWatchFile(sampleFamily) };
const GODPARENT_NAME = 'Ruy de Souza';
export const reactWindows = [
  servedWindow(WindowName.ALERTS, startAlerts),
  servedWindow(WindowName.BACKUPS, startBackups),
  servedWindow(WindowName.FAILURES, startFailures),
  { family: glossaryFamily(), name: WindowName.GLOSSARY, start: startGlossary, value: 'dito' },
  { family: sceneFamily, name: WindowName.PEOPLE, start: startPeopleOfChild, value: 'lago' },
  {
    family: familyWithPerson('aunt', { godparents: [{ name: GODPARENT_NAME }] }),
    name: WindowName.GODPARENT,
    start: startGodparent,
    value: godparentKey({ baptismId: 'aunt', name: GODPARENT_NAME }),
  },
  { family: sceneFamily, name: WindowName.KINSHIP, start: startKinship, value: 'child,aunt' },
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
  { family: questionFamily(), name: WindowName.PROGRESS, start: startProgress, value: '' },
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
