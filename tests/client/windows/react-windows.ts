import type { Family } from '#source/client/family/family-types';
import { WindowName } from '#source/client/app/open-windows';
import { godparentKey } from '#source/client/godparents/godparent-key';
import { startGodparent } from '#source/client/godparents/godparent-window';
import { startRecollections } from '#source/client/recollections/recollection-window';
import { startSuggestions } from '#source/client/suggestions/suggestions-window';
import { startHistory } from '#source/client/tree-changes/history-window';
import { startUnlink } from '#source/client/tree-changes/unlink-window';
import { sampleFamily } from '#tests/support/sample-family';
import { familyWithPerson } from '#tests/support/scene-family';

const GODPARENT_NAME = 'Ruy de Souza';
export const reactWindows = [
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

export type ReactWindow = { family: Family; name: WindowName; start: () => void; value: string };
