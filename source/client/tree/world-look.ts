import type { CanopyScene } from '#source/client/tree/canopy-scene';
import { Nearness } from '#source/client/tree/scene-part';

export enum CardMatch {
  HIT = 'hit',
  NONE = 'none',
  ON_THE_WAY = 'on-the-way',
}

export enum LimbLight {
  DIMMED = 'dimmed',
  LIT = 'lit',
  RESTING = 'resting',
}

export function limbLight(
  litIds: ReadonlySet<string> | null,
  { childId, parentId }: LinkedPair,
): LimbLight {
  if (litIds == null) {
    return LimbLight.RESTING;
  }
  return litIds.has(parentId) && litIds.has(childId) ? LimbLight.LIT : LimbLight.DIMMED;
}

export function nearnessOf(nearnessByKey: NearnessByKey, key: string): Nearness {
  return nearnessByKey.get(key) ?? Nearness.WAITING;
}

type LinkedPair = { childId: string; parentId: string };

export type NearnessByKey = ReadonlyMap<string, Nearness>;

export type WorldLook = {
  litIds: ReadonlySet<string> | null;
  matchById: ReadonlyMap<string, CardMatch>;
  nearnessByKey: NearnessByKey;
  newBudKeys: ReadonlySet<string>;
  newcomerIds: ReadonlySet<string>;
  scene: CanopyScene;
  selectedId: string | null;
};
