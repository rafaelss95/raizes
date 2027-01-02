import type { CanopyLayout, Union } from '#source/client/tree/canopy-types';
import type { Couple } from '#source/client/tree/couples';
import { KinLine, kinLineOf } from '#source/client/family/kin-couples';
import { radiusOf } from '#source/client/tree/avatar-radius';
import { isLinesView } from '#source/client/tree/canopy-measures';
import { areSideBySide } from '#source/client/tree/couple-gap';
import { markPlaces, rowCouple } from '#source/client/tree/couples';

const SHORT_LINE_IN_PIXELS = 24;

export function kinLines(layout: CanopyLayout): ReadonlyArray<KinLineLook> {
  const placedById = new Map(layout.placedPeople.map((placed) => [placed.id, placed]));
  return layout.unions.flatMap((union) => {
    const kinLine = kinLineOf(union.firstId, union.secondId);
    const couple = rowCouple(union, placedById);
    return kinLine === KinLine.NONE || couple == null
      ? []
      : spansOf(couple, layout).map(({ left, right, y }) => ({
          kinLine,
          left,
          level: Math.abs(couple.first.level),
          right,
          union,
          y,
        }));
  });
}

function spansOf(couple: Couple, layout: CanopyLayout): ReadonlyArray<Span> {
  const { first, second } = couple;
  const places = markPlaces(couple, layout);
  if (places.length > 1) {
    return places.map(({ x, y }) => ({
      left: x - SHORT_LINE_IN_PIXELS,
      right: x + SHORT_LINE_IN_PIXELS,
      y,
    }));
  }
  if (areSideBySide(first, second) && !isLinesView()) {
    return [];
  }
  const [afterFirst, beforeSecond] = [first, second].map((placed) =>
    isLinesView() ? radiusOf(placed) : placed.width / 2,
  );
  return places.map(({ y }) => ({
    left: first.x + (afterFirst ?? 0),
    right: second.x - (beforeSecond ?? 0),
    y,
  }));
}

type KinCouple = { kinLine: KinLine; level: number; union: Union };

export type KinLineLook = KinCouple & Span;

type Span = { left: number; right: number; y: number };
