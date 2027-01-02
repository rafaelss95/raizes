import type { Scene } from '#tests/screens/scenes';
import { PHONE_TAG } from '#tests/screens/screen-tags';
import { stateScenes } from '#tests/screens/state-scenes';

const onlyOnPhone = new Set<Scene>(stateScenes);

export function isShared(scene: Scene): boolean {
  return scene.tag == null && !onlyOnPhone.has(scene);
}

export function sceneTags(scene: Scene): string[] {
  return isShared(scene) ? [] : [PHONE_TAG];
}
