import type { CanopyLayout } from '#source/client/tree/canopy-types';
import type { Couple } from '#source/client/tree/couples';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { KinLine, kinLineOf } from '#source/client/family/kin-couples';
import { radiusOf } from '#source/client/tree/avatar-radius';
import { isLinesView } from '#source/client/tree/canopy-measures';
import { areSideBySide, markPlaces, rowCouple } from '#source/client/tree/couples';

const LINE_DISTANCE_IN_PIXELS = 2.5;
const SHORT_LINE_IN_PIXELS = 24;

export function kinLinesHtml(layout: CanopyLayout): string {
  const placedById = new Map(layout.placedPeople.map((placed) => [placed.id, placed]));
  return layout.unions
    .flatMap((union) => {
      const kinLine = kinLineOf(union.firstId, union.secondId);
      const couple = rowCouple(union, placedById);
      if (kinLine === KinLine.NONE || couple == null) {
        return [];
      }
      return spansOf(couple, layout).map(
        ({ left, right, y }) =>
          `<path class="kin-gap" d="M ${left} ${y} H ${right}"/><path class="kin-line" data-kin="${kinLine}" data-link="${union.firstId}${VALUE_SEPARATOR}${union.secondId}" data-spouse="${Math.abs(couple.first.level)}" d="M ${left} ${y - LINE_DISTANCE_IN_PIXELS} H ${right} M ${left} ${y + LINE_DISTANCE_IN_PIXELS} H ${right}"/>`,
      );
    })
    .join('');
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
  const isUnderCards = areSideBySide(first, second) && !isLinesView();
  const [afterFirst, beforeSecond] = [first, second].map((placed) => {
    const edge = isLinesView() ? radiusOf(placed) : placed.width / 2;
    return isUnderCards ? -edge : edge;
  });
  return places.map(({ y }) => ({
    left: first.x + (afterFirst ?? 0),
    right: second.x - (beforeSecond ?? 0),
    y,
  }));
}

type Span = { left: number; right: number; y: number };
