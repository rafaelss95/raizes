import type { Family } from '#source/client/family/family-types';
import { WindowName } from '#source/client/app/open-windows';
import { startGlossary } from '#source/client/glossary/glossary-window';
import { godparentKey } from '#source/client/godparents/godparent-key';
import { startGodparent } from '#source/client/godparents/godparent-window';
import { startReports } from '#source/client/scenes/family-reports/report-window';
import { glossaryFamily } from '#tests/support/glossary-family';
import { familyWithPerson, sceneFamily } from '#tests/support/scene-family';

const GODPARENT_NAME = 'Ruy de Souza';
export const reactWindows = [
  { family: glossaryFamily(), name: WindowName.GLOSSARY, start: startGlossary, value: 'dito' },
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

export type ReactWindow = { family: Family; name: WindowName; start: () => void; value: string };
