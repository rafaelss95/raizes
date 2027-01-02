import type { FamilyLane, LaneLink } from '#source/client/scenes/print-tree/family-lanes';
import type { Spring } from '#source/client/scenes/print-tree/row-spacing';
import { groupedBy } from '#source/client/family/grouped';
import { lanesOf } from '#source/client/scenes/print-tree/family-lanes';

export function channelsOf(
  links: ReadonlyArray<RoutedLink>,
  middles: ReadonlyMap<string, number>,
): FamilyChannels {
  const places = links.flatMap((link, index) => {
    const { from, to } = endsOf(link, middles);
    const levels = crossedLevels(link);
    return levels.map((level, step) => ({
      key: channelKey(index, level),
      level,
      middle: from + ((to - from) * (step + 1)) / (levels.length + 1),
    }));
  });
  const springs = links.flatMap((link, index) => {
    const levels = crossedLevels(link);
    const stops = [
      { key: link.parentBlock, offset: link.parentOffset },
      ...levels.map((level) => ({ key: channelKey(index, level), offset: 0 })),
      { key: link.childBlock, offset: link.childOffset },
    ];
    return levels.length === 0
      ? []
      : stops.slice(1).map((stop, step) => springTo(stop, stops[step] ?? stop));
  });
  return { places: groupedBy(places, ({ level }) => level), springs };
}

export function routesOf<T extends RoutedLink>(
  links: ReadonlyArray<T>,
  middles: ReadonlyMap<string, number>,
): FamilyRoutes<T> {
  const bands = new Map<number, LaneLink[]>();
  const planned = links.map((link, index) => {
    const { from, to } = endsOf(link, middles);
    const channels = crossedLevels(link).map((level) => middles.get(channelKey(index, level)) ?? 0);
    const places = [from, channels, to].flat();
    const step = stepOf(link);
    const parts = places.slice(1).map((toX, part): RoutePart => {
      const level = link.parentLevel + part * step;
      const key = part === 0 ? link.parentKey : `${index} ${level}`;
      const fromX = places[part] ?? from;
      const laneLinks = bands.get(level) ?? [];
      laneLinks.push({ fromX, parentKey: key, toX });
      bands.set(level, laneLinks);
      return { key, level, toX };
    });
    return { fromX: from, link, parts };
  });
  const lanes = new Map([...bands].map(([level, laneLinks]) => [level, lanesOf(laneLinks)]));
  return {
    laneCounts: new Map(
      [...lanes].map(([level, own]) => [
        level,
        new Set([...own.values()].map(({ share }) => share)).size,
      ]),
    ),
    lanes,
    routes: planned,
  };
}

function channelKey(link: number, level: number): string {
  return `channel ${link} ${level}`;
}

function crossedLevels(link: RoutedLink): ReadonlyArray<number> {
  const { childLevel, parentLevel } = link;
  const isBelow = childLevel < parentLevel;
  return isBelow
    ? Array.from(
        { length: parentLevel - childLevel - 1 },
        (_level, index) => parentLevel - 1 - index,
      )
    : Array.from({ length: childLevel - parentLevel + 1 }, (_level, index) => parentLevel + index);
}

function endsOf(link: RoutedLink, middles: ReadonlyMap<string, number>): LinkEnds {
  return {
    from: (middles.get(link.parentBlock) ?? 0) + link.parentOffset,
    to: (middles.get(link.childBlock) ?? 0) + link.childOffset,
  };
}

function springTo(stop: RouteStop, before: RouteStop): Spring {
  return {
    from: stop.key,
    fromOffset: stop.offset,
    to: before.key,
    toOffset: before.offset,
    weight: 0.35,
  };
}

function stepOf({ childLevel, parentLevel }: RoutedLink): number {
  return childLevel < parentLevel ? -1 : 1;
}

export type FamilyChannel = { key: string; level: number; middle: number };

type FamilyChannels = {
  places: ReadonlyMap<number, ReadonlyArray<FamilyChannel>>;
  springs: ReadonlyArray<Spring>;
};

type FamilyRoute<T> = { fromX: number; link: T; parts: ReadonlyArray<RoutePart> };

export type FamilyRoutes<T> = {
  laneCounts: ReadonlyMap<number, number>;
  lanes: ReadonlyMap<number, ReadonlyMap<string, FamilyLane>>;
  routes: ReadonlyArray<FamilyRoute<T>>;
};

type LinkEnds = { from: number; to: number };

export type RoutePart = { key: string; level: number; toX: number };

type RouteStop = { key: string; offset: number };

type RoutedLink = {
  childBlock: string;
  childLevel: number;
  childOffset: number;
  parentBlock: string;
  parentKey: string;
  parentLevel: number;
  parentOffset: number;
};
