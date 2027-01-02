import type { PageMove } from '#source/client/design-system/page-flight';
import type { Point } from '#source/client/motion/curves';
import type { Area } from '#source/client/scenes/book-film/sheets';
import type { LabelPlace, PagePlace } from '#source/client/scenes/book-preview/page-places';
import type { Sample, SampleName } from '#source/client/scenes/book-preview/samples';
import type { BookPart } from '#source/client/scenes/book/book-types';
import { closedBookArea } from '#source/client/scenes/book-film/book-film';
import { pagePlaces, tilePage } from '#source/client/scenes/book-preview/page-places';
import { labelWidth } from '#source/client/scenes/book-preview/part-label';
import { samples } from '#source/client/scenes/book-preview/samples';
import { bookOrder } from '#source/client/scenes/book/book-types';

const closed = { growth: 1.08, tilt: -0.1 };
const durations = { close: 640, gather: 700, grow: 560, travel: 820 };
export const COVER_FADE_IN_SECONDS = durations.grow / 1000;
const PILE_STEP_IN_PIXELS = 0.8;
const slot = { scale: 0.125, spread: 17, turn: 5 };

export function gatheredMoves(chosen: ReadonlySet<BookPart>, film: Area): PageMoves {
  const shown = samplesOf(chosen);
  return pileMoves(shown, film, (index) => ({
    look: { scale: 0.6, tilt: 0 },
    timing: { delay: (shown.length - index) * 30, duration: durations.gather, isLifted: false },
  }));
}

export function grownMoves(chosen: ReadonlySet<BookPart>, film: Area): PageMoves {
  return pileMoves(samplesOf(chosen), film, () => ({
    look: { scale: 1, tilt: closed.tilt },
    timing: { delay: 0, duration: durations.grow, isLifted: false },
  }));
}

export function settledMoves({ areas, before, chosen, isMoving }: Settling): PageMoves {
  const isLeaving = before != null && [...before].some((part) => !chosen.has(part));
  const shownParts = bookOrder.filter((part) => chosen.has(part));
  const groups = shownParts.map((part) => ({
    count: matesOf(part).length,
    labelWidth: labelWidth(part),
  }));
  const { labels, pages } = pagePlaces(groups, areas.desk);
  const shown = samplesOf(chosen);
  const isTraveling = ({ part }: Sample): boolean =>
    before != null && before.has(part) !== chosen.has(part);
  const isStill = !samples.some((sample) => isTraveling(sample) || isMoving(sample.name));
  const moves = samples.map((sample, position) => {
    const mates = matesOf(sample.part);
    const index = mates.indexOf(sample);
    const turn = { index, isLeaving, isTraveling: isTraveling(sample) };
    const place =
      pages[shown.indexOf(sample)] ??
      slotPlace(areas.slots.get(sample.part), index - (mates.length - 1) / 2);
    const timing = isStill ? { delay: 0, duration: 0, isLifted: false } : moveTiming(turn);
    const order = samples.length - position + (turn.isTraveling ? samples.length : 0);
    const layer = isMoving(sample.name) && !turn.isTraveling ? null : order;
    return [sample.name, { ...timing, layer, place: { turn: 0, ...place } }] as const;
  });
  return {
    labels: new Map(shownParts.flatMap((part, index) => placedLabel(part, labels[index]))),
    pages: new Map(moves),
  };
}

function matesOf(part: BookPart): ReadonlyArray<Sample> {
  return samples.filter((sample) => sample.part === part);
}

function moveTiming({ index, isLeaving, isTraveling }: TurnToMove): MoveTiming {
  if (!isTraveling) {
    return { delay: isLeaving ? 240 : 0, duration: durations.close, isLifted: false };
  }
  const delay = index * 90 + (isLeaving ? 0 : 140);
  return { delay, duration: durations.travel, isLifted: true };
}

function pileMoves(
  shown: ReadonlyArray<Sample>,
  film: Area,
  stepOf: (index: number) => PileStep,
): PageMoves {
  const book = closedBookArea(film);
  const middle = { x: book.x + book.width / 2, y: book.y + book.height / 2 };
  const whole = (book.height / tilePage.height) * closed.growth;
  const moves = shown.map((sample, index) => {
    const { look, timing } = stepOf(index);
    const place = pilePlace(middle, { index, scale: whole * look.scale, tilt: look.tilt });
    return [sample.name, { ...timing, layer: null, place }] as const;
  });
  return { labels: new Map(), pages: new Map(moves) };
}

function pilePlace({ x, y }: Point, { index, scale, tilt }: Pile): PageMove['place'] {
  const half = { height: tilePage.height / 2, width: tilePage.width / 2 };
  const across = half.width * Math.cos(tilt) - half.height * Math.sin(tilt);
  const down = half.width * Math.sin(tilt) + half.height * Math.cos(tilt);
  const step = index * PILE_STEP_IN_PIXELS;
  return {
    scale,
    turn: (tilt * 180) / Math.PI,
    x: x - across * scale + step,
    y: y - down * scale + step,
  };
}

function placedLabel(
  part: BookPart,
  place: LabelPlace | undefined,
): ReadonlyArray<readonly [BookPart, LabelPlace]> {
  return place == null ? [] : [[part, place]];
}

function samplesOf(chosen: ReadonlySet<BookPart>): ReadonlyArray<Sample> {
  return samples.filter(({ part }) => chosen.has(part));
}

function slotPlace(area: Area | undefined, side: number): PagePlace {
  const { height, width, x, y } = area ?? { height: 0, width: 0, x: 0, y: 0 };
  return {
    scale: slot.scale,
    turn: Math.sign(side) * slot.turn,
    x: x + (width - tilePage.width * slot.scale) / 2 + side * slot.spread,
    y: y + (height - tilePage.height * slot.scale) / 2,
  };
}

export type DeskAreas = { desk: Area; slots: ReadonlyMap<BookPart, Area> };

type MoveTiming = { delay: number; duration: number; isLifted: boolean };

export type PageMoves = {
  labels: ReadonlyMap<BookPart, LabelPlace>;
  pages: ReadonlyMap<SampleName, PageMove>;
};

type Pile = { index: number; scale: number; tilt: number };

type PileLook = { scale: number; tilt: number };

type PileStep = { look: PileLook; timing: MoveTiming };

type Settling = {
  areas: DeskAreas;
  before: ReadonlySet<BookPart> | null;
  chosen: ReadonlySet<BookPart>;
  isMoving: (name: SampleName) => boolean;
};

type TurnToMove = { index: number; isLeaving: boolean; isTraveling: boolean };
