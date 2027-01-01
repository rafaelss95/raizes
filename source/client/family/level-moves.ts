import type { LevelChange, Person } from '#source/client/family/family-types';
import { ScaleLevel } from '#source/client/family/family-types';
import { groupedBy } from '#source/client/family/grouped';
import { LinkLevel, writtenParentLevel } from '#source/client/family/link-level';

export enum LevelMove {
  DOWN = 'down',
  UP = 'up',
}

const scaleLevels = {
  [LinkLevel.DOCUMENT]: ScaleLevel.CONFIRMED,
  [LinkLevel.FAMILY]: ScaleLevel.CONFIRMED,
  [LinkLevel.PROBABLE]: ScaleLevel.PROBABLE,
  [LinkLevel.VERY_PROBABLE]: ScaleLevel.VERY_PROBABLE,
} satisfies Record<LinkLevel, ScaleLevel>;
const weakestFirst = [ScaleLevel.PROBABLE, ScaleLevel.VERY_PROBABLE, ScaleLevel.CONFIRMED] as const;

export function levelChangesBetween(
  before: KnownLevels,
  now: KnownLevels,
  createdAt: string,
): ReadonlyArray<LevelChange> {
  return Object.entries(now).flatMap(([childId, levels]) =>
    Object.entries(levels).flatMap(([parentId, after]) => {
      const old = before[childId]?.[parentId];
      return old == null || old === after
        ? []
        : [{ after, before: old, childId, createdAt, parentId }];
    }),
  );
}

export function levelMove({ after, before }: LevelStep): LevelMove {
  return weakestFirst.indexOf(after) > weakestFirst.indexOf(before) ? LevelMove.UP : LevelMove.DOWN;
}

export function levelSteps(changes: ReadonlyArray<LevelChange>): ReadonlyArray<LevelStep> {
  const steps = groupedBy(changes, ({ after, before, childId, createdAt }) =>
    [createdAt, childId, before, after].join(' '),
  );
  return [...steps.values()].flatMap((links) => {
    const [first] = links;
    if (first == null) {
      return [];
    }
    const { parentId: _parentId, ...step } = first;
    return [{ ...step, parentIds: links.map(({ parentId }) => parentId).toSorted() }];
  });
}

export function scaleLevelOf(level: LinkLevel): ScaleLevel {
  return scaleLevels[level];
}

export function writtenLevels(people: ReadonlyArray<Person>): KnownLevels {
  return Object.fromEntries(
    people.flatMap((person) => {
      const { father, id, mother } = person;
      const parentIds = [father, mother].filter((parentId) => parentId != null);
      const levels = parentIds.map(
        (parentId) => [parentId, scaleLevelOf(writtenParentLevel(person, parentId))] as const,
      );
      return levels.length === 0 ? [] : [[id, Object.fromEntries(levels)]];
    }),
  );
}

export type KnownLevels = Readonly<Record<string, Readonly<Record<string, ScaleLevel>>>>;

export type LevelStep = Omit<LevelChange, 'parentId'> & StepParents;

type StepParents = { parentIds: ReadonlyArray<string> };
