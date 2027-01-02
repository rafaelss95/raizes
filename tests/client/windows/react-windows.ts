import { vi } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { startGlossary } from '#source/client/glossary/glossary-window';
import { godparentKey } from '#source/client/godparents/godparent-key';
import { startGodparent } from '#source/client/godparents/godparent-window';
import { startKinship } from '#source/client/kinship-window/kinship-window';
import { startLevelChanges } from '#source/client/levels/level-changes-window';
import { startOrigins } from '#source/client/origins/origins-window';
import { startPeople } from '#source/client/people/people-window';
import { startProgress } from '#source/client/progress/progress-window';
import { glossaryFamily } from '#tests/support/glossary-family';
import { questionFamily } from '#tests/support/question-family';
import { familyWithPerson, sceneFamily } from '#tests/support/scene-family';

const GODPARENT_NAME = 'Ruy de Souza';
export const reactWindows = [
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
  { family: questionFamily(), name: WindowName.PROGRESS, start: startProgress, value: '' },
] as const satisfies ReadonlyArray<ReactWindow>;

function startPeopleOfChild(): void {
  viewState.rootId = 'child';
  startPeople();
}

export type ReactWindow = { family: Family; name: WindowName; start: () => void; value: string };
