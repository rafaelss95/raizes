import type { Family } from '#source/client/family/family-types';
import { WindowName } from '#source/client/app/open-windows';
import { startBackups } from '#source/client/backups/backups-window';
import { godparentKey } from '#source/client/godparents/godparent-key';
import { startGodparent } from '#source/client/godparents/godparent-window';
import { startQuestions } from '#source/client/questions/questions-window';
import { startRecollections } from '#source/client/recollections/recollection-window';
import { startFailures } from '#source/client/site-failures/failures-window';
import { startSuggestions } from '#source/client/suggestions/suggestions-window';
import { startHistory } from '#source/client/tree-changes/history-window';
import { startUnlink } from '#source/client/tree-changes/unlink-window';
import { startAlerts } from '#source/client/tree-watch/alerts-window';
import { treeWatchFile } from '#source/client/tree-watch/tree-watch-file';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { memoryStore } from '#tests/support/memory-store';
import { sampleFamily } from '#tests/support/sample-family';
import { familyWithPerson } from '#tests/support/scene-family';
import { ADMINISTRATOR_EMAIL } from '#tests/support/worker-calls';

const siteFiles = { 'tree-watch.json': treeWatchFile(sampleFamily) };
const GODPARENT_NAME = 'Ruy de Souza';
export const reactWindows = [
  servedWindow(WindowName.ALERTS, startAlerts),
  servedWindow(WindowName.BACKUPS, startBackups),
  servedWindow(WindowName.FAILURES, startFailures),
  {
    family: familyWithPerson('aunt', { godparents: [{ name: GODPARENT_NAME }] }),
    name: WindowName.GODPARENT,
    start: startGodparent,
    value: godparentKey({ baptismId: 'aunt', name: GODPARENT_NAME }),
  },
  { family: sampleFamily, name: WindowName.HISTORY, start: startHistory, value: '' },
  servedWindow(WindowName.QUESTIONS, startQuestions),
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

export type ReactWindow = { family: Family; name: WindowName; start: () => void; value: string };
