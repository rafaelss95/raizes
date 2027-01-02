import type { Family } from '#source/client/family/family-types';
import { WindowName } from '#source/client/app/open-windows';
import { godparentKey } from '#source/client/godparents/godparent-key';
import { startGodparent } from '#source/client/godparents/godparent-window';
import { startStories } from '#source/client/stories/stories-window';
import { familyWithPerson } from '#tests/support/scene-family';
import { storyFamily } from '#tests/support/story-family';

const GODPARENT_NAME = 'Ruy de Souza';
export const reactWindows = [
  {
    family: familyWithPerson('aunt', { godparents: [{ name: GODPARENT_NAME }] }),
    name: WindowName.GODPARENT,
    start: startGodparent,
    value: godparentKey({ baptismId: 'aunt', name: GODPARENT_NAME }),
  },
  { family: storyFamily, name: WindowName.STORIES, start: startStories, value: 'lago' },
] as const satisfies ReadonlyArray<ReactWindow>;

export type ReactWindow = { family: Family; name: WindowName; start: () => void; value: string };
