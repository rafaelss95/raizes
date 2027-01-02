import type { KinshipPath, PathPoint } from '#source/client/kinship-window/kinship-path';
import { isViewer } from '#source/client/app/viewer';
import { personOf } from '#source/client/family/family-store';
import { shortPersonName } from '#source/client/family/names';
import { pathKinship } from '#source/client/kinship-window/path-kinship';
import { kinshipWindowCopy } from '#source/client/texts/kinship-window-texts';

const FIGURE_TOP = 28;
const HALF = 0.5;
const NARROWEST_NOTE = 100;

export enum FigurePlace {
  ENDPOINT = 'endpoint',
  MIDDLE = 'middle',
}

export function pathFigures({ points, stepX }: KinshipPath): ReadonlyArray<PathFigure> {
  const endpointIds = [points.at(0), points.at(-1)].flatMap((end) => end?.step.id ?? []);
  return points.flatMap((point, step) =>
    placesOf(point, stepX).map(({ id, left }) => {
      const isEndpoint = endpointIds.includes(id);
      const person = personOf(id);
      return {
        fullName: person.name,
        id,
        kinship: isEndpoint || stepX < NARROWEST_NOTE ? null : pathKinship(id, endpointIds),
        left,
        name: isViewer(id) ? kinshipWindowCopy.you : shortPersonName(person),
        place: isEndpoint ? FigurePlace.ENDPOINT : FigurePlace.MIDDLE,
        step,
        top: point.y - FIGURE_TOP,
        width: stepX,
      };
    }),
  );
}

function placesOf({ step, x }: PathPoint, stepX: number): ReadonlyArray<FigureLeft> {
  const { id, spouse } = step;
  return spouse == null
    ? [{ id, left: x - stepX * HALF }]
    : [
        { id, left: x - stepX },
        { id: spouse, left: x },
      ];
}

type FigureLeft = { id: string; left: number };

export type PathFigure = {
  fullName: string;
  id: string;
  kinship: string | null;
  left: number;
  name: string;
  place: FigurePlace;
  step: number;
  top: number;
  width: number;
};
