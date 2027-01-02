import type { Step } from '#tests/screens/scene-steps';
import type { ScreenVisit } from '#tests/screens/screen-visit';
import { stateScenes } from '#tests/screens/state-scenes';
import { viewScenes } from '#tests/screens/view-scenes';
import { windowScenes } from '#tests/screens/window-scenes';

export const scenes: ReadonlyArray<Scene> = [viewScenes, windowScenes, stateScenes].flat();

export type Scene = SceneDescription & ScreenVisit;

type SceneDescription = {
  address: string;
  name?: string;
  steps?: ReadonlyArray<Step>;
  tag?: string;
};
