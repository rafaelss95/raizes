import type { FamilySide } from '#source/client/family/family-types';
import type { LifeEvent } from '#source/client/family/life-events';
import type { Point } from '#source/client/motion/curves';

type GroupedPlaces = {
  diameter: number;
  isProbable: boolean;
  key: string;
  names: ReadonlyArray<string>;
  personIds: ReadonlySet<string>;
  placeIds: ReadonlyArray<string>;
  side: FamilySide | null;
};

export type Inset = { bottom: number; left: number; right: number; top: number };

export type PlaceGroup = GroupedPlaces & Point;

export type PlaceVisits = {
  isProbable: boolean;
  visits: ReadonlyMap<string, ReadonlyArray<LifeEvent>>;
};

export type ShownPlaces = ReadonlyMap<string, PlaceVisits>;

export type TravelLeg = {
  from: string;
  isProbable: boolean;
  personId: string;
  to: string;
  year: number | null;
};
