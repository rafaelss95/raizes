import type { ScreenSize } from '#source/client/scenes/camera/camera';
import type { DotChapter } from '#source/client/scenes/family-dots/dot-chapters';
import type { PlacedGroup } from '#source/client/scenes/family-dots/dot-layout';
import { familySide } from '#source/client/family/family-side';
import { FamilySide } from '#source/client/family/family-types';
import { ancestorDepths } from '#source/client/family/relatives';
import { dotLayout } from '#source/client/scenes/family-dots/dot-layout';
import { least } from '#source/domain/extremes';

export enum DotTone {
  CREAM = 'cream',
  DIM = 'dim',
  FATHER = 'father',
  GOLD = 'gold',
  MOTHER = 'mother',
}

const SIDES_CHAPTER = 1;
const TOUCH_REACH_IN_PIXELS = 22;

export function dotFilm(
  personId: string,
  chapters: ReadonlyArray<DotChapter>,
  size: ScreenSize,
): DotFilm {
  const [whole] = chapters;
  const ids = whole?.groups.flatMap((group) => group.ids) ?? [];
  const orders = new Map(ids.map((id, order) => [id, order]));
  const ancestors = ancestorDepths(personId);
  const sides = new Map(ids.map((id) => [id, familySide(id, personId)]));
  const toneOf = (id: string, { index, isUnknown }: DotMoment): DotTone => {
    if (index === chapters.length - 1) {
      return ancestors.has(id) ? DotTone.GOLD : DotTone.DIM;
    }
    return isUnknown ? DotTone.DIM : sideTone(index < SIDES_CHAPTER ? null : sides.get(id));
  };
  const scenes = chapters.map((chapter, index): DotScene => {
    const groups = dotLayout(chapter, size);
    const dots: SceneDot[] = [];
    for (const { dots: placed, group, radius } of groups) {
      for (const { id, x, y } of placed) {
        const tone = toneOf(id, { index, isUnknown: group.isUnknown });
        dots[orders.get(id) ?? 0] = { radius, tone, x, y };
      }
    }
    return { dots, groups };
  });
  return { ids, scenes };
}

export function nearestDot(
  { ids, scenes }: DotFilm,
  index: number,
  { x, y }: Place,
): string | null {
  const distances = (scenes[index]?.dots ?? []).map((dot) => Math.hypot(dot.x - x, dot.y - y));
  const distance = distances.length === 0 ? TOUCH_REACH_IN_PIXELS : least(distances);
  return distance < TOUCH_REACH_IN_PIXELS ? (ids[distances.indexOf(distance)] ?? null) : null;
}

function sideTone(side: FamilySide | null | undefined): DotTone {
  switch (side) {
    case FamilySide.FATHER:
      return DotTone.FATHER;
    case FamilySide.MOTHER:
      return DotTone.MOTHER;
    case null:
    case undefined:
      return DotTone.CREAM;
  }
}

export type DotFilm = { ids: ReadonlyArray<string>; scenes: ReadonlyArray<DotScene> };

type DotLook = { radius: number; tone: DotTone };

type DotMoment = { index: number; isUnknown: boolean };

type DotScene = { dots: ReadonlyArray<SceneDot>; groups: ReadonlyArray<PlacedGroup> };

type Place = { x: number; y: number };

export type SceneDot = DotLook & Place;
