import { screen } from '@testing-library/react';
import type { Family } from '#source/client/family/family-types';
import { setAccessRole } from '#source/client/access/access-role';
import { showWindow, WindowName } from '#source/client/app/open-windows';
import { viewState } from '#source/client/app/view-state';
import { startArchive } from '#source/client/archive/archive-window';
import { startBackups } from '#source/client/backups/backups-window';
import { startCorrection } from '#source/client/corrections/correction-window';
import { startExport } from '#source/client/export/export-window';
import { setFamily } from '#source/client/family/family-store';
import { startHypothesisForm } from '#source/client/forms/hypothesis-form';
import { startSuggestionForm } from '#source/client/forms/suggestion-form';
import { startGlossary } from '#source/client/glossary/glossary-window';
import { godparentKey } from '#source/client/godparents/godparent-key';
import { startGodparent } from '#source/client/godparents/godparent-window';
import { startPeople } from '#source/client/people/people-window';
import { startProposal } from '#source/client/proposals/proposal-window';
import { startQuestions } from '#source/client/questions/questions-window';
import { startRecollections } from '#source/client/recollections/recollection-window';
import { startReports } from '#source/client/scenes/family-reports/report-window';
import { startSearch } from '#source/client/search/search-window';
import { startFailures } from '#source/client/site-failures/failures-window';
import { startSuggestions } from '#source/client/suggestions/suggestions-window';
import { startEdit } from '#source/client/tree-changes/edit-window';
import { startHistory } from '#source/client/tree-changes/history-window';
import { startUnlink } from '#source/client/tree-changes/unlink-window';
import { startAlerts } from '#source/client/tree-watch/alerts-window';
import { treeWatchFile } from '#source/client/tree-watch/tree-watch-file';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { answered, settled } from '#tests/client/windows/screen-page';
import { roleAs } from '#tests/support/access-role';
import { glossaryFamily } from '#tests/support/glossary-family';
import { memoryStore } from '#tests/support/memory-store';
import { sampleFamily } from '#tests/support/sample-family';
import { sampleHypotheses } from '#tests/support/sample-hypotheses';
import { familyWithPerson, sceneFamily } from '#tests/support/scene-family';
import { ADMINISTRATOR_EMAIL } from '#tests/support/worker-calls';

const siteFiles = { 'tree-watch.json': treeWatchFile(sampleFamily) };
const familyWithHypotheses = { ...sampleFamily, hypotheses: sampleHypotheses };
const GODPARENT_NAME = 'Ruy de Souza';
export const reactWindows = [
  servedWindow(WindowName.ALERTS, startAlerts),
  servedWindow(WindowName.BACKUPS, startBackups),
  servedWindow(WindowName.FAILURES, startFailures),
  { family: sceneFamily, name: WindowName.ARCHIVE, start: startArchive, value: '' },
  { family: sceneFamily, name: WindowName.EXPORT, start: startExport, value: '' },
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

function startFamilySuggestion(): void {
  setAccessRole(roleAs(AccessProfile.FAMILY));
  startSuggestionForm();
}

function startPeopleOfChild(): void {
  viewState.rootId = 'child';
  startPeople();
}

export type ReactWindow = { family: Family; name: WindowName; start: () => void; value: string };
