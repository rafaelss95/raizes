import { vi } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { WindowName } from '#source/client/app/open-windows';
import { viewState } from '#source/client/app/view-state';
import { startExport } from '#source/client/export/export-window';
import { startGlossary } from '#source/client/glossary/glossary-window';
import { godparentKey } from '#source/client/godparents/godparent-key';
import { startGodparent } from '#source/client/godparents/godparent-window';
import { startPeople } from '#source/client/people/people-window';
import { startBook } from '#source/client/scenes/book/book-window';
import { startReports } from '#source/client/scenes/family-reports/report-window';
import { drawOnFakeCanvases } from '#tests/client/support/drawn-canvases';
import { FakeSizeObserver } from '#tests/client/support/fake-size-observer';
import { glossaryFamily } from '#tests/support/glossary-family';
import { familyWithPerson, sceneFamily } from '#tests/support/scene-family';

const GODPARENT_NAME = 'Ruy de Souza';
export const reactWindows = [
  { family: sceneFamily, name: WindowName.BOOK, start: startDrawnBook, value: '' },
  { family: sceneFamily, name: WindowName.EXPORT, start: startExport, value: '' },
  { family: glossaryFamily(), name: WindowName.GLOSSARY, start: startGlossary, value: 'dito' },
  { family: sceneFamily, name: WindowName.PEOPLE, start: startPeopleOfChild, value: 'lago' },
  {
    family: familyWithPerson('aunt', { godparents: [{ name: GODPARENT_NAME }] }),
    name: WindowName.GODPARENT,
    start: startGodparent,
    value: godparentKey({ baptismId: 'aunt', name: GODPARENT_NAME }),
  },
  {
    family: sceneFamily,
    name: WindowName.REPORT,
    start: startReports,
    value: 'descendants,grandfather',
  },
] as const satisfies ReadonlyArray<ReactWindow>;

function startDrawnBook(): void {
  viewState.rootId = 'child';
  drawOnFakeCanvases();
  vi.stubGlobal('ResizeObserver', FakeSizeObserver);
  startBook();
}

function startPeopleOfChild(): void {
  viewState.rootId = 'child';
  startPeople();
}

export type ReactWindow = { family: Family; name: WindowName; start: () => void; value: string };
